const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer, criarRepositoriesEmMemoria } = require('../../src/container');
const { gerarSwagger } = require('../../scripts/swagger/gerar');
const documentacao = require('../../swagger.json');
const { dadosDeLivro, dadosDeUsuario } = require('../helpers/dados');

const METODOS_HTTP = ['get', 'post', 'put', 'patch', 'delete'];

/** O "hoje" dos exemplos do documento (o dia do empréstimo no prazo). */
const HOJE = new Date('2026-12-10T10:00:00.000Z');

/** Operações documentadas, como pares [`GET /livros/{id}`, operação]. */
const operacoes = Object.entries(documentacao.paths).flatMap(([caminho, porMetodo]) =>
  Object.entries(porMetodo)
    .filter(([metodo]) => METODOS_HTTP.includes(metodo))
    .map(([metodo, operacao]) => [`${metodo.toUpperCase()} ${caminho}`, operacao]),
);

/** Rotas registradas na app, no mesmo formato (`:id` vira `{id}`, como no OpenAPI). */
function rotasDaApp(app) {
  const rotas = [];
  const percorrer = (camadas) => {
    for (const camada of camadas) {
      if (camada.route) {
        const caminho = camada.route.path.replace(/:(\w+)/g, '{$1}');
        for (const metodo of Object.keys(camada.route.methods)) {
          rotas.push(`${metodo.toUpperCase()} ${caminho}`);
        }
      } else if (camada.handle?.stack) {
        // Router montado com app.use(router), sem prefixo, como em routes/index.js.
        percorrer(camada.handle.stack);
      }
    }
  };
  percorrer(app.router.stack);
  // As rotas que servem a própria documentação não fazem parte dela.
  return rotas.filter((rota) => !rota.includes(' /api-docs'));
}

/** Todos os `$ref` do documento, em qualquer profundidade. */
function referencias(no) {
  if (Array.isArray(no)) {
    return no.flatMap(referencias);
  }
  if (no && typeof no === 'object') {
    return Object.entries(no).flatMap(([chave, valor]) =>
      chave === '$ref' ? [valor] : referencias(valor),
    );
  }
  return [];
}

/** O que um `$ref` interno (`#/components/...`) aponta, ou undefined se não existir. */
function resolver(ref) {
  return ref
    .replace(/^#\//, '')
    .split('/')
    .reduce((no, chave) => no?.[chave], documentacao);
}

/** Códigos HTTP sob os quais as operações usam a resposta `nome` dos componentes. */
function codigosDaResposta(nome) {
  const codigos = operacoes.flatMap(([, operacao]) =>
    Object.entries(operacao.responses)
      .filter(([, resposta]) => resposta.$ref === `#/components/responses/${nome}`)
      .map(([codigo]) => Number(codigo)),
  );
  return [...new Set(codigos)];
}

/** Exemplo de uma resposta dos componentes: `Livro` (exemplo único) ou `Emprestimo.atrasado`. */
function exemplo(chave) {
  const [nome, nomeDoExemplo] = chave.split('.');
  const conteudo = documentacao.components.responses[nome].content['application/json'];
  return nomeDoExemplo ? conteudo.examples[nomeDoExemplo].value : conteudo.example;
}

describe('Documentação da API (Swagger)', () => {
  let app;
  let repositories;
  let hoje;

  beforeEach(() => {
    hoje = HOJE;
    repositories = criarRepositoriesEmMemoria();
    app = createApp(buildContainer({ repositories, dateProvider: { hoje: () => hoje } }));
  });

  const api = () => request(app);
  const cadastrarLivro = (extras) => api().post('/livros').send(dadosDeLivro(extras));
  const cadastrarUsuario = (extras) => api().post('/usuarios').send(dadosDeUsuario(extras));
  const emprestar = (usuarioId, livroId) => api().post('/emprestimos').send({ usuarioId, livroId });
  const devolver = (id) => api().patch(`/emprestimos/${id}/devolucao`);

  /** Livro 1 com 3 exemplares, usuária 1 (aluna) e o empréstimo 1 dela, feito HOJE. */
  const comUmEmprestimo = async () => {
    await cadastrarLivro();
    await cadastrarUsuario();
    await emprestar(1, 1);
  };

  // Os outros usuários e o outro livro dos exemplos do documento.
  const SEGUNDO_ALUNO = {
    nome: 'Bruno Lima',
    matricula: '2026002',
    email: 'bruno.lima@example.com',
  };
  const PROFESSORA = {
    nome: 'Carla Mendes',
    matricula: 'P1001',
    email: 'carla.mendes@example.com',
    tipo: 'PROFESSOR',
  };
  const OUTRO_LIVRO = {
    titulo: 'Domain-Driven Design',
    autor: 'Eric Evans',
    isbn: '9780321125217',
    categoria: 'Arquitetura de software',
    quantidadeTotal: 2,
  };

  describe('endereços', () => {
    it('GET /api-docs/ mostra a interface do Swagger', async () => {
      const resposta = await api().get('/api-docs/');

      expect(resposta.status).toBe(200);
      expect(resposta.headers['content-type']).toMatch(/text\/html/);
      expect(resposta.text).toContain('swagger-ui');
    });

    it('GET /api-docs.json devolve o documento OpenAPI (o swagger.json)', async () => {
      const resposta = await api().get('/api-docs.json');

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual(documentacao);
    });
  });

  describe('documento', () => {
    it('está igual ao que `npm run swagger` gera a partir das rotas', async () => {
      // Se falhar, alguma rota ou o scripts/swagger/documento.js mudou: rode `npm run swagger`.
      expect(await gerarSwagger({ gravarEm: null })).toEqual(documentacao);
    });

    it('documenta todas as rotas da app, e só elas', () => {
      expect(operacoes.map(([rota]) => rota).sort()).toEqual(rotasDaApp(app).sort());
    });

    it('não tem referência ($ref) quebrada', () => {
      const quebradas = referencias(documentacao).filter((ref) => resolver(ref) === undefined);

      expect(quebradas).toEqual([]);
    });

    it.each(operacoes)(
      '%s tem tag, resumo, descrição e as respostas que se espera',
      (rota, operacao) => {
        const [metodo, caminho] = rota.split(' ');
        const codigos = Object.keys(operacao.responses).map(Number);
        const parametrosDoCaminho = (operacao.parameters ?? [])
          .filter((parametro) => parametro.in === 'path')
          .map((parametro) => parametro.name);
        const obrigatorios = [
          ...(caminho === '/health' ? [] : [500]),
          ...(caminho.includes('{id}') ? [400, 404] : []),
        ];

        expect(operacao.tags).toHaveLength(1);
        expect(operacao.summary).toEqual(expect.any(String));
        expect(operacao.description).toEqual(expect.any(String));
        expect(codigos.filter((codigo) => codigo >= 200 && codigo < 300)).toHaveLength(1);
        expect(codigos).toEqual(expect.arrayContaining(obrigatorios));
        expect(parametrosDoCaminho).toEqual(caminho.includes('{id}') ? ['id'] : []);
        expect(Boolean(operacao.requestBody)).toBe(['POST', 'PUT'].includes(metodo));
      },
    );
  });

  // Cada exemplo de erro do documento é reproduzido aqui, na API de verdade: a resposta tem
  // que sair igual ao exemplo e com o código HTTP sob o qual ele está documentado.
  describe('exemplos de erro', () => {
    const jsonMalformado = (caminho) =>
      api().post(caminho).set('Content-Type', 'application/json').send('{"titulo": ');

    const CENARIOS = {
      'ErroDeValidacaoLivro.corpo': () =>
        api()
          .post('/livros')
          .send({ titulo: '  ', autor: 'Robert C. Martin', isbn: '978-85', categoria: 'TI' }),
      'ErroDeValidacaoLivro.id': () => api().put('/livros/abc').send(dadosDeLivro()),
      'ErroDeValidacaoLivro.json': () => jsonMalformado('/livros'),
      'ErroDeValidacaoUsuario.corpo': () => cadastrarUsuario({ email: 'ana', tipo: 'VISITANTE' }),
      'ErroDeValidacaoUsuario.id': () => api().put('/usuarios/abc').send(dadosDeUsuario()),
      'ErroDeValidacaoUsuario.json': () => jsonMalformado('/usuarios'),
      'ErroDeValidacaoEmprestimo.corpo': () => api().post('/emprestimos').send({ livroId: 0 }),
      'ErroDeValidacaoEmprestimo.json': () => jsonMalformado('/emprestimos'),
      'ErroDeValidacaoId.id': () => api().get('/livros/abc'),
      'ErroNosFiltros.repetido': () => api().get('/livros?titulo=a&titulo=b'),
      'ErroNosFiltros.tipo': () => api().get('/usuarios?tipo=VISITANTE'),
      'ErroNosFiltros.status': () => api().get('/emprestimos?status=PERDIDO&usuarioId=0'),
      'LivroNaoEncontrado.livro': () => api().get('/livros/42'),
      'UsuarioNaoEncontrado.usuario': () => api().get('/usuarios/42'),
      'EmprestimoNaoEncontrado.emprestimo': () => api().get('/emprestimos/42'),
      'UsuarioOuLivroNaoEncontrado.usuario': () => emprestar(9, 9),
      'UsuarioOuLivroNaoEncontrado.livro': async () => {
        await cadastrarUsuario();
        return emprestar(1, 9);
      },
      'IsbnRepetido.isbn': async () => {
        await cadastrarLivro();
        return cadastrarLivro({ titulo: 'Outro título' });
      },
      'LivroComEmprestimos.rn08': async () => {
        await comUmEmprestimo();
        await devolver(1);
        return api().delete('/livros/1');
      },
      'MatriculaOuEmailRepetido.matricula': async () => {
        await cadastrarUsuario();
        return cadastrarUsuario({ email: 'outro.email@example.com' });
      },
      'MatriculaOuEmailRepetido.email': async () => {
        await cadastrarUsuario();
        return cadastrarUsuario({ matricula: '2026002' });
      },
      'UsuarioComEmprestimos.rn08': async () => {
        await comUmEmprestimo();
        await devolver(1);
        return api().delete('/usuarios/1');
      },
      'TotalMenorQueEmprestados.total': async () => {
        await comUmEmprestimo();
        await emprestar(1, 1);
        return api()
          .put('/livros/1')
          .send(dadosDeLivro({ quantidadeTotal: 1 }));
      },
      'EmprestimoRecusado.rn03': async () => {
        await comUmEmprestimo();
        hoje = new Date('2026-12-18T10:00:00.000Z'); // um dia depois do prazo de 7 dias
        return emprestar(1, 1);
      },
      'EmprestimoRecusado.rn01': async () => {
        await comUmEmprestimo();
        await emprestar(1, 1);
        await emprestar(1, 1);
        return emprestar(1, 1);
      },
      'EmprestimoRecusado.rn05': async () => {
        await cadastrarLivro({ quantidadeTotal: 1 });
        await cadastrarUsuario();
        await emprestar(1, 1);
        return emprestar(1, 1);
      },
      'EmprestimoJaDevolvido.rn06': async () => {
        await comUmEmprestimo();
        await devolver(1);
        return devolver(1);
      },
      'ErroInterno.interno': () => {
        jest
          .spyOn(repositories.livroRepository, 'listar')
          .mockRejectedValue(new Error('banco fora do ar'));
        return api().get('/livros');
      },
    };

    it('todo exemplo de erro do documento tem um cenário aqui', () => {
      const exemplosDeErro = Object.entries(documentacao.components.responses)
        .map(([nome, resposta]) => [nome, resposta.content?.['application/json']])
        .filter(([, conteudo]) => conteudo?.schema.$ref === '#/components/schemas/Erro')
        .flatMap(([nome, conteudo]) => Object.keys(conteudo.examples).map((ex) => `${nome}.${ex}`));

      expect(Object.keys(CENARIOS).sort()).toEqual(exemplosDeErro.sort());
    });

    it.each(Object.keys(CENARIOS))('%s sai igual da API', async (chave) => {
      const resposta = await CENARIOS[chave]();

      expect(codigosDaResposta(chave.split('.')[0])).toEqual([resposta.status]);
      expect(resposta.body).toEqual(exemplo(chave));
    });
  });

  // Os exemplos de sucesso de um único registro também são conferidos na API de verdade
  // (corpo, código HTTP e o cabeçalho Location das criações).
  describe('exemplos de sucesso', () => {
    const CENARIOS = {
      Saude: () => api().get('/health'),
      LivroCriado: () => cadastrarLivro(),
      Livro: async () => {
        await comUmEmprestimo();
        return api().get('/livros/1');
      },
      UsuarioCriado: () => cadastrarUsuario(),
      Usuario: async () => {
        await cadastrarUsuario();
        return api().get('/usuarios/1');
      },
      'EmprestimoCriado.aluno': async () => {
        await cadastrarLivro();
        await cadastrarUsuario();
        return emprestar(1, 1);
      },
      'EmprestimoCriado.professor': async () => {
        await cadastrarLivro();
        await cadastrarUsuario();
        await cadastrarUsuario(SEGUNDO_ALUNO);
        await cadastrarUsuario(PROFESSORA);
        return emprestar(3, 1);
      },
      'Emprestimo.ativo': async () => {
        await comUmEmprestimo();
        return api().get('/emprestimos/1');
      },
      'Emprestimo.atrasado': async () => {
        hoje = new Date('2026-11-25T10:00:00.000Z');
        await cadastrarLivro();
        await cadastrarLivro(OUTRO_LIVRO);
        await cadastrarUsuario();
        await cadastrarUsuario(SEGUNDO_ALUNO);
        await emprestar(1, 1);
        await emprestar(2, 2);
        hoje = HOJE;
        return api().get('/emprestimos/2');
      },
      EmprestimoDevolvido: async () => {
        await comUmEmprestimo();
        hoje = new Date('2026-12-15T09:30:00.000Z');
        return devolver(1);
      },
    };

    it.each(Object.keys(CENARIOS))('%s sai igual da API', async (chave) => {
      const nome = chave.split('.')[0];
      const location = documentacao.components.responses[nome].headers?.Location;

      const resposta = await CENARIOS[chave]();

      expect(codigosDaResposta(nome)).toEqual([resposta.status]);
      expect(resposta.body).toEqual(exemplo(chave));
      expect(resposta.headers.location).toBe(location?.schema.example);
    });
  });
});
