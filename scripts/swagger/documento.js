const { version } = require('../../package.json');
const TipoUsuario = require('../../src/domain/entities/TipoUsuario');
const StatusEmprestimo = require('../../src/domain/entities/StatusEmprestimo');
const { MAIOR_INTEIRO } = require('../../src/interfaces/validators/comum');

/*
 * Documento base do Swagger (OpenAPI 3): tudo o que o swagger-autogen não descobre sozinho
 * lendo as rotas. Os comentários `#swagger` de cada rota apontam para os componentes daqui
 * ($ref), então um exemplo ou uma mensagem muda num lugar só.
 *
 * Os enums e o maior inteiro vêm do próprio código, para a documentação não divergir dele.
 */

const schema = (nome) => ({ $ref: `#/components/schemas/${nome}` });
const listaDe = (nome) => ({ type: 'array', items: schema(nome) });
const json = (conteudo) => ({ 'application/json': conteudo });

/** Corpo de erro no formato padrão da API. */
function erro(tipo, mensagem, detalhes = []) {
  return { erro: tipo, mensagem, detalhes };
}

/** Resposta de erro: sempre o schema Erro, com exemplos nomeados ({ nome: { summary, value } }). */
function respostaDeErro(descricao, exemplos) {
  return { description: descricao, content: json({ schema: schema('Erro'), examples: exemplos }) };
}

/** Corpo do 400 da validação: cada item de `detalhes` aponta o campo, onde estava e o problema. */
const invalido = (detalhes) =>
  erro('ValidationError', 'A requisição tem dados inválidos', detalhes);

/** Parâmetro de filtro opcional na query string. */
function filtro(nome, descricao, schemaDoFiltro = { type: 'string' }) {
  return {
    name: nome,
    in: 'query',
    required: false,
    description: descricao,
    schema: schemaDoFiltro,
  };
}

const idPositivo = { type: 'integer', minimum: 1, maximum: MAIOR_INTEIRO };
const tipos = Object.values(TipoUsuario);
const status = Object.values(StatusEmprestimo);

// Exemplos usados em todo o documento, para os dados contarem a mesma história.
const LIVRO = {
  id: 1,
  titulo: 'Código Limpo',
  autor: 'Robert C. Martin',
  isbn: '9788576082675',
  categoria: 'Programação',
  quantidadeTotal: 3,
  quantidadeDisponivel: 2,
};
const OUTRO_LIVRO = {
  id: 2,
  titulo: 'Domain-Driven Design',
  autor: 'Eric Evans',
  isbn: '9780321125217',
  categoria: 'Arquitetura de software',
  quantidadeTotal: 2,
  quantidadeDisponivel: 1,
};
const ALUNA = {
  id: 1,
  nome: 'Ana Souza',
  matricula: '2026001',
  email: 'ana.souza@example.com',
  tipo: TipoUsuario.ALUNO,
};
const ALUNO = {
  id: 2,
  nome: 'Bruno Lima',
  matricula: '2026002',
  email: 'bruno.lima@example.com',
  tipo: TipoUsuario.ALUNO,
};
const PROFESSORA = {
  id: 3,
  nome: 'Carla Mendes',
  matricula: 'P1001',
  email: 'carla.mendes@example.com',
  tipo: TipoUsuario.PROFESSOR,
};
const EMPRESTIMO_ATIVO = {
  id: 1,
  usuarioId: 1,
  livroId: 1,
  dataEmprestimo: '2026-12-10T10:00:00.000Z',
  dataDevolucaoPrevista: '2026-12-17T10:00:00.000Z',
  dataDevolucao: null,
  status: StatusEmprestimo.ATIVO,
};
const EMPRESTIMO_ATRASADO = {
  id: 2,
  usuarioId: 2,
  livroId: 2,
  dataEmprestimo: '2026-11-25T10:00:00.000Z',
  dataDevolucaoPrevista: '2026-12-02T10:00:00.000Z',
  dataDevolucao: null,
  status: StatusEmprestimo.ATRASADO,
};
const EMPRESTIMO_DEVOLVIDO = {
  ...EMPRESTIMO_ATIVO,
  dataDevolucao: '2026-12-15T09:30:00.000Z',
  status: StatusEmprestimo.DEVOLVIDO,
};

const semId = ({ id: _id, quantidadeDisponivel: _disponivel, ...dados }) => dados;

module.exports = {
  info: {
    title: 'Biblioteca API',
    version,
    description: [
      'API RESTful para gerenciar o empréstimo de livros de uma biblioteca escolar: acervo,',
      'usuários (alunos e professores) e empréstimos, com as regras de negócio RN01 a RN08.',
      '',
      'Todos os erros têm o mesmo formato: `{ erro, mensagem, detalhes }`. O campo `detalhes`',
      'só vem preenchido no 400 da validação de entrada, com um item por campo inválido.',
      '',
      'Códigos usados: 200 e 201 (sucesso), 204 (removido, sem corpo), 400 (entrada inválida),',
      '404 (não encontrado), 409 (conflito: dado repetido ou registro em uso), 422 (regra de',
      'negócio violada) e 500 (erro inesperado, sem detalhes internos).',
    ].join('\n'),
  },
  // Endereço relativo: o "Try it out" chama a mesma API que serviu a documentação, em qualquer porta.
  servers: [{ url: '/', description: 'API em execução' }],
  tags: [
    {
      name: 'Livros',
      description: 'Acervo: cadastro e consulta de livros e do estoque de exemplares.',
    },
    { name: 'Usuários', description: 'Alunos e professores que pegam livros emprestados.' },
    {
      name: 'Empréstimos',
      description: 'Empréstimo, devolução e consulta, com as regras RN01 a RN06.',
    },
    { name: 'Saúde', description: 'Verificação de que a API está no ar.' },
  ],
  components: {
    // '@schemas' mantém os JSON Schemas como estão (com `schemas`, o swagger-autogen os leria
    // como exemplos).
    '@schemas': {
      Livro: {
        type: 'object',
        description: 'Obra do acervo e o estoque dos seus exemplares.',
        required: Object.keys(LIVRO),
        properties: {
          id: { type: 'integer', example: LIVRO.id },
          titulo: { type: 'string', example: LIVRO.titulo },
          autor: { type: 'string', example: LIVRO.autor },
          isbn: {
            type: 'string',
            description: 'ISBN-10 ou ISBN-13, só dígitos (o ISBN-10 pode terminar em X)',
            example: LIVRO.isbn,
          },
          categoria: { type: 'string', example: LIVRO.categoria },
          quantidadeTotal: { type: 'integer', example: LIVRO.quantidadeTotal },
          quantidadeDisponivel: {
            type: 'integer',
            description: 'Exemplares na biblioteca agora. Controlada pelo sistema (RN04).',
            example: LIVRO.quantidadeDisponivel,
          },
        },
      },
      LivroEntrada: {
        type: 'object',
        description:
          'Corpo de POST e PUT. Espaços nas pontas dos textos são removidos. A quantidade ' +
          'disponível é calculada pelo sistema: se vier no corpo, é descartada.',
        required: ['titulo', 'autor', 'isbn', 'categoria', 'quantidadeTotal'],
        properties: {
          titulo: { type: 'string', minLength: 1, example: LIVRO.titulo },
          autor: { type: 'string', minLength: 1, example: LIVRO.autor },
          isbn: {
            type: 'string',
            pattern: '^(\\d{9}[\\dXx]|\\d{13})$',
            description:
              '10 ou 13 dígitos, sem traços; no ISBN-10, o último pode ser X (guardado ' +
              'maiúsculo). Não pode repetir (RN07).',
            example: LIVRO.isbn,
          },
          categoria: { type: 'string', minLength: 1, example: LIVRO.categoria },
          quantidadeTotal: {
            type: 'integer',
            minimum: 1,
            maximum: MAIOR_INTEIRO,
            description: 'Número inteiro; "3", em texto, é recusado.',
            example: LIVRO.quantidadeTotal,
          },
        },
      },
      Usuario: {
        type: 'object',
        description: 'Quem pega livros emprestados.',
        required: Object.keys(ALUNA),
        properties: {
          id: { type: 'integer', example: ALUNA.id },
          nome: { type: 'string', example: ALUNA.nome },
          matricula: { type: 'string', example: ALUNA.matricula },
          email: { type: 'string', format: 'email', example: ALUNA.email },
          tipo: {
            type: 'string',
            enum: tipos,
            description:
              'Define o prazo de devolução (RN02): 7 dias para ALUNO, 14 para PROFESSOR.',
            example: ALUNA.tipo,
          },
        },
      },
      UsuarioEntrada: {
        type: 'object',
        description: 'Corpo de POST e PUT. Espaços nas pontas dos textos são removidos.',
        required: ['nome', 'matricula', 'email', 'tipo'],
        properties: {
          nome: { type: 'string', minLength: 1, example: ALUNA.nome },
          matricula: {
            type: 'string',
            minLength: 1,
            description: 'Não pode repetir (RN07).',
            example: ALUNA.matricula,
          },
          email: {
            type: 'string',
            format: 'email',
            description:
              'Guardado em minúsculas. Não pode repetir, nem com outras maiúsculas (RN07).',
            example: ALUNA.email,
          },
          tipo: { type: 'string', enum: tipos, example: ALUNA.tipo },
        },
      },
      Emprestimo: {
        type: 'object',
        description: 'Retirada de um exemplar de um livro por um usuário.',
        required: Object.keys(EMPRESTIMO_ATIVO),
        properties: {
          id: { type: 'integer', example: EMPRESTIMO_ATIVO.id },
          usuarioId: { type: 'integer', example: EMPRESTIMO_ATIVO.usuarioId },
          livroId: { type: 'integer', example: EMPRESTIMO_ATIVO.livroId },
          dataEmprestimo: {
            type: 'string',
            format: 'date-time',
            example: EMPRESTIMO_ATIVO.dataEmprestimo,
          },
          dataDevolucaoPrevista: {
            type: 'string',
            format: 'date-time',
            description: 'Data do empréstimo mais o prazo do tipo de usuário (RN02).',
            example: EMPRESTIMO_ATIVO.dataDevolucaoPrevista,
          },
          dataDevolucao: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            description: 'Preenchida na devolução.',
            example: null,
          },
          status: {
            type: 'string',
            enum: status,
            description:
              'ATRASADO é calculado na consulta: empréstimo em aberto cuja devolução prevista ' +
              'já passou. No banco ficam só ATIVO e DEVOLVIDO.',
            example: EMPRESTIMO_ATIVO.status,
          },
        },
      },
      EmprestimoEntrada: {
        type: 'object',
        description:
          'Corpo de POST /emprestimos. Datas, prazo e status são calculados pelo sistema; se ' +
          'vierem no corpo, são descartados.',
        required: ['usuarioId', 'livroId'],
        properties: {
          usuarioId: { ...idPositivo, example: 1 },
          livroId: { ...idPositivo, example: 1 },
        },
      },
      Erro: {
        type: 'object',
        description: 'Formato de todas as respostas de erro.',
        required: ['erro', 'mensagem', 'detalhes'],
        properties: {
          erro: { type: 'string', description: 'Tipo do erro', example: 'NotFoundError' },
          mensagem: { type: 'string', example: 'Livro 42 não encontrado' },
          detalhes: {
            type: 'array',
            description: 'Preenchido só no 400 da validação: um item por problema.',
            items: schema('DetalheDoErro'),
          },
        },
      },
      DetalheDoErro: {
        type: 'object',
        required: ['campo', 'local', 'mensagem'],
        properties: {
          campo: { type: 'string', example: 'quantidadeTotal' },
          local: { type: 'string', enum: ['body', 'query', 'params'], example: 'body' },
          mensagem: { type: 'string', example: 'Campo obrigatório' },
        },
      },
    },

    parameters: {
      FiltroTitulo: filtro('titulo', 'Trecho do título, sem diferenciar maiúsculas. Ex.: `limpo`'),
      FiltroAutor: filtro('autor', 'Trecho do nome do autor. Ex.: `martin`'),
      FiltroCategoria: filtro('categoria', 'Trecho da categoria. Ex.: `programação`'),
      FiltroNome: filtro('nome', 'Trecho do nome, sem diferenciar maiúsculas. Ex.: `souza`'),
      FiltroTipo: filtro('tipo', 'Tipo de usuário', { type: 'string', enum: tipos }),
      FiltroStatus: filtro('status', 'Status calculado para hoje', {
        type: 'string',
        enum: status,
      }),
      FiltroUsuarioId: filtro('usuarioId', 'Só os empréstimos deste usuário', idPositivo),
      FiltroLivroId: filtro('livroId', 'Só os empréstimos deste livro', idPositivo),
    },

    requestBodies: {
      LivroEntrada: {
        required: true,
        content: json({ schema: schema('LivroEntrada'), example: semId(LIVRO) }),
      },
      UsuarioEntrada: {
        required: true,
        content: json({ schema: schema('UsuarioEntrada'), example: semId(ALUNA) }),
      },
      EmprestimoEntrada: {
        required: true,
        content: json({
          schema: schema('EmprestimoEntrada'),
          example: { usuarioId: 1, livroId: 1 },
        }),
      },
    },

    responses: {
      Saude: {
        description: 'A API está no ar.',
        content: json({
          schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' } } },
          example: { status: 'ok' },
        }),
      },
      SemConteudo: { description: 'Removido. A resposta não tem corpo.' },

      Livro: {
        description: 'O livro.',
        content: json({ schema: schema('Livro'), example: LIVRO }),
      },
      LivroCriado: {
        description: 'Livro cadastrado. A quantidade disponível começa igual à total.',
        headers: {
          Location: {
            description: 'Endereço do livro criado',
            schema: { type: 'string', example: '/livros/1' },
          },
        },
        content: json({ schema: schema('Livro'), example: { ...LIVRO, quantidadeDisponivel: 3 } }),
      },
      ListaDeLivros: {
        description: 'Livros que combinam com os filtros (lista vazia se nenhum combinar).',
        content: json({ schema: listaDe('Livro'), example: [LIVRO, OUTRO_LIVRO] }),
      },

      Usuario: {
        description: 'O usuário.',
        content: json({ schema: schema('Usuario'), example: ALUNA }),
      },
      UsuarioCriado: {
        description: 'Usuário cadastrado.',
        headers: {
          Location: {
            description: 'Endereço do usuário criado',
            schema: { type: 'string', example: '/usuarios/1' },
          },
        },
        content: json({ schema: schema('Usuario'), example: ALUNA }),
      },
      ListaDeUsuarios: {
        description: 'Usuários que combinam com os filtros (lista vazia se nenhum combinar).',
        content: json({ schema: listaDe('Usuario'), example: [ALUNA, ALUNO, PROFESSORA] }),
      },

      Emprestimo: {
        description: 'O empréstimo, com o status calculado para hoje.',
        content: json({
          schema: schema('Emprestimo'),
          examples: {
            ativo: { summary: 'No prazo', value: EMPRESTIMO_ATIVO },
            atrasado: { summary: 'Atrasado', value: EMPRESTIMO_ATRASADO },
          },
        }),
      },
      EmprestimoCriado: {
        description: 'Empréstimo registrado e um exemplar a menos no estoque (RN04).',
        headers: {
          Location: {
            description: 'Endereço do empréstimo criado',
            schema: { type: 'string', example: '/emprestimos/1' },
          },
        },
        content: json({
          schema: schema('Emprestimo'),
          examples: {
            aluno: { summary: 'Aluno: 7 dias de prazo', value: EMPRESTIMO_ATIVO },
            professor: {
              summary: 'Professor: 14 dias de prazo',
              value: {
                ...EMPRESTIMO_ATIVO,
                usuarioId: 3,
                dataDevolucaoPrevista: '2026-12-24T10:00:00.000Z',
              },
            },
          },
        }),
      },
      EmprestimoDevolvido: {
        description: 'Devolução registrada com a data de hoje; o exemplar volta ao estoque (RN04).',
        content: json({ schema: schema('Emprestimo'), example: EMPRESTIMO_DEVOLVIDO }),
      },
      ListaDeEmprestimos: {
        description: 'Empréstimos que combinam com os filtros, com o status calculado para hoje.',
        content: json({
          schema: listaDe('Emprestimo'),
          example: [EMPRESTIMO_ATIVO, EMPRESTIMO_ATRASADO, { ...EMPRESTIMO_DEVOLVIDO, id: 3 }],
        }),
      },

      ErroDeValidacaoLivro: respostaDeErro('Dados inválidos.', {
        corpo: {
          summary: 'Campos inválidos no corpo',
          value: invalido([
            { campo: 'titulo', local: 'body', mensagem: 'Não pode ficar vazio' },
            {
              campo: 'isbn',
              local: 'body',
              mensagem: 'Deve ter 10 ou 13 dígitos, sem traços (no ISBN-10, o último pode ser X)',
            },
            { campo: 'quantidadeTotal', local: 'body', mensagem: 'Campo obrigatório' },
          ]),
        },
        id: {
          summary: 'Id inválido (só no PUT)',
          value: invalido([
            { campo: 'id', local: 'params', mensagem: 'O id deve ser um número inteiro positivo' },
          ]),
        },
        json: {
          summary: 'JSON malformado',
          value: erro('ValidationError', 'O corpo da requisição não é um JSON válido'),
        },
      }),
      ErroDeValidacaoUsuario: respostaDeErro('Dados inválidos.', {
        corpo: {
          summary: 'Campos inválidos no corpo',
          value: invalido([
            { campo: 'email', local: 'body', mensagem: 'E-mail inválido' },
            {
              campo: 'tipo',
              local: 'body',
              mensagem: 'Opção inválida: esperava uma das seguintes opções: "ALUNO"|"PROFESSOR"',
            },
          ]),
        },
        id: {
          summary: 'Id inválido (só no PUT)',
          value: invalido([
            { campo: 'id', local: 'params', mensagem: 'O id deve ser um número inteiro positivo' },
          ]),
        },
        json: {
          summary: 'JSON malformado',
          value: erro('ValidationError', 'O corpo da requisição não é um JSON válido'),
        },
      }),
      ErroDeValidacaoEmprestimo: respostaDeErro('Dados inválidos.', {
        corpo: {
          summary: 'Campos inválidos no corpo',
          value: invalido([
            { campo: 'usuarioId', local: 'body', mensagem: 'Campo obrigatório' },
            { campo: 'livroId', local: 'body', mensagem: 'Deve ser um número inteiro positivo' },
          ]),
        },
        json: {
          summary: 'JSON malformado',
          value: erro('ValidationError', 'O corpo da requisição não é um JSON válido'),
        },
      }),
      ErroDeValidacaoId: respostaDeErro('O id não é um número inteiro positivo.', {
        id: {
          summary: 'Id inválido',
          value: invalido([
            { campo: 'id', local: 'params', mensagem: 'O id deve ser um número inteiro positivo' },
          ]),
        },
      }),
      ErroNosFiltros: respostaDeErro('Filtro inválido na query string.', {
        repetido: {
          summary: 'Filtro repetido (?titulo=a&titulo=b)',
          value: invalido([
            {
              campo: 'titulo',
              local: 'query',
              mensagem: 'Entrada inválida: esperava um texto, recebeu um vetor',
            },
          ]),
        },
        tipo: {
          summary: 'Tipo de usuário desconhecido',
          value: invalido([
            {
              campo: 'tipo',
              local: 'query',
              mensagem: 'Opção inválida: esperava uma das seguintes opções: "ALUNO"|"PROFESSOR"',
            },
          ]),
        },
        status: {
          summary: 'Status desconhecido ou id inválido',
          value: invalido([
            {
              campo: 'status',
              local: 'query',
              mensagem:
                'Opção inválida: esperava uma das seguintes opções: "ATIVO"|"DEVOLVIDO"|"ATRASADO"',
            },
            { campo: 'usuarioId', local: 'query', mensagem: 'Deve ser um número inteiro positivo' },
          ]),
        },
      }),

      LivroNaoEncontrado: respostaDeErro('Livro não encontrado.', {
        livro: {
          summary: 'Livro inexistente',
          value: erro('NotFoundError', 'Livro 42 não encontrado'),
        },
      }),
      UsuarioNaoEncontrado: respostaDeErro('Usuário não encontrado.', {
        usuario: {
          summary: 'Usuário inexistente',
          value: erro('NotFoundError', 'Usuário 42 não encontrado'),
        },
      }),
      EmprestimoNaoEncontrado: respostaDeErro('Empréstimo não encontrado.', {
        emprestimo: {
          summary: 'Empréstimo inexistente',
          value: erro('NotFoundError', 'Empréstimo 42 não encontrado'),
        },
      }),
      UsuarioOuLivroNaoEncontrado: respostaDeErro('O usuário ou o livro não existe.', {
        usuario: {
          summary: 'Usuário inexistente',
          value: erro('NotFoundError', 'Usuário 9 não encontrado'),
        },
        livro: {
          summary: 'Livro inexistente',
          value: erro('NotFoundError', 'Livro 9 não encontrado'),
        },
      }),

      IsbnRepetido: respostaDeErro('Já existe outro livro com este ISBN (RN07).', {
        isbn: {
          summary: 'RN07: ISBN repetido',
          value: erro('ConflictError', 'Já existe um livro com o ISBN 9788576082675'),
        },
      }),
      LivroComEmprestimos: respostaDeErro(
        'O livro tem empréstimos registrados, mesmo já devolvidos, e não pode ser removido (RN08).',
        {
          rn08: {
            summary: 'RN08: livro com empréstimos',
            value: erro(
              'ConflictError',
              'O livro 1 tem empréstimos registrados e não pode ser removido',
            ),
          },
        },
      ),
      MatriculaOuEmailRepetido: respostaDeErro(
        'Já existe outro usuário com esta matrícula ou este e-mail (RN07).',
        {
          matricula: {
            summary: 'RN07: matrícula repetida',
            value: erro('ConflictError', 'Já existe um usuário com a matrícula 2026001'),
          },
          email: {
            summary: 'RN07: e-mail repetido',
            value: erro('ConflictError', 'Já existe um usuário com o e-mail ana.souza@example.com'),
          },
        },
      ),
      UsuarioComEmprestimos: respostaDeErro(
        'O usuário tem empréstimos registrados, mesmo já devolvidos, e não pode ser removido (RN08).',
        {
          rn08: {
            summary: 'RN08: usuário com empréstimos',
            value: erro(
              'ConflictError',
              'O usuário 1 tem empréstimos registrados e não pode ser removido',
            ),
          },
        },
      ),

      TotalMenorQueEmprestados: respostaDeErro(
        'A nova quantidade total é menor que a de exemplares emprestados agora.',
        {
          total: {
            summary: 'Total menor que os emprestados',
            value: erro(
              'BusinessRuleError',
              'A quantidade total não pode ser menor que os 2 exemplares emprestados',
            ),
          },
        },
      ),
      EmprestimoRecusado: respostaDeErro(
        'Uma regra de negócio impediu o empréstimo. Nada foi gravado.',
        {
          rn03: {
            summary: 'RN03: usuário com empréstimo atrasado',
            value: erro('BusinessRuleError', 'Usuário possui empréstimo atrasado'),
          },
          rn01: {
            summary: 'RN01: já tem 3 empréstimos em aberto',
            value: erro(
              'BusinessRuleError',
              'O usuário já tem 3 empréstimos em aberto, o máximo permitido',
            ),
          },
          rn05: {
            summary: 'RN05: livro sem exemplar disponível',
            value: erro(
              'BusinessRuleError',
              'O livro "Código Limpo" não tem exemplares disponíveis',
            ),
          },
        },
      ),
      EmprestimoJaDevolvido: respostaDeErro('O empréstimo já foi devolvido (RN06).', {
        rn06: {
          summary: 'RN06: devolução repetida',
          value: erro('BusinessRuleError', 'Este empréstimo já foi devolvido'),
        },
      }),

      ErroInterno: respostaDeErro('Erro inesperado. O cliente não recebe detalhes internos.', {
        interno: {
          summary: 'Erro inesperado',
          value: erro('InternalServerError', 'Erro interno do servidor'),
        },
      }),
    },
  },
};
