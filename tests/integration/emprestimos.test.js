const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer, criarRepositoriesEmMemoria } = require('../../src/container');
const { dadosDeLivro, dadosDeUsuario } = require('../helpers/dados');

const MENSAGEM_ID = 'O id deve ser um número inteiro positivo';
const UM_DIA = 24 * 60 * 60 * 1000;

/** O "hoje" do começo de cada teste. */
const HOJE = new Date('2026-12-10T10:00:00.000Z');

/** Data `dias` depois de HOJE, no formato em que sai no JSON. */
function diasDepoisDeHoje(dias) {
  return new Date(HOJE.getTime() + dias * UM_DIA).toISOString();
}

// A app é a de verdade, com repositories em memória e um relógio falso. O teste decide que dia
// é hoje e adianta o relógio para ver o empréstimo atrasar, sem esperar dias de verdade.
describe('API de empréstimos', () => {
  let app;
  let repositories;
  let hoje;

  beforeEach(() => {
    hoje = HOJE;
    repositories = criarRepositoriesEmMemoria();
    const relogio = { hoje: () => hoje };
    app = createApp(buildContainer({ repositories, dateProvider: relogio }));
  });

  const passarDias = (dias) => {
    hoje = new Date(hoje.getTime() + dias * UM_DIA);
  };

  const cadastrarLivro = (extras) => request(app).post('/livros').send(dadosDeLivro(extras));
  const cadastrarUsuario = () => request(app).post('/usuarios').send(dadosDeUsuario());
  const cadastrarProfessor = () =>
    request(app)
      .post('/usuarios')
      .send(
        dadosDeUsuario({
          nome: 'Bruno Lima',
          matricula: 'P1001',
          email: 'bruno.lima@example.com',
          tipo: 'PROFESSOR',
        }),
      );
  const emprestar = (usuarioId, livroId) =>
    request(app).post('/emprestimos').send({ usuarioId, livroId });
  const devolver = (id) => request(app).patch(`/emprestimos/${id}/devolucao`);
  const disponiveis = async (livroId) =>
    (await request(app).get(`/livros/${livroId}`)).body.quantidadeDisponivel;

  describe('POST /emprestimos', () => {
    it('empresta ao aluno por 7 dias e responde 201 com o endereço (RN02)', async () => {
      await cadastrarLivro();
      await cadastrarUsuario();

      const resposta = await emprestar(1, 1);

      expect(resposta.status).toBe(201);
      expect(resposta.headers.location).toBe('/emprestimos/1');
      expect(resposta.body).toEqual({
        id: 1,
        usuarioId: 1,
        livroId: 1,
        dataEmprestimo: diasDepoisDeHoje(0),
        dataDevolucaoPrevista: diasDepoisDeHoje(7),
        dataDevolucao: null,
        status: 'ATIVO',
      });
    });

    it('dá 14 dias de prazo ao professor (RN02)', async () => {
      await cadastrarLivro();
      await cadastrarProfessor();

      const resposta = await emprestar(1, 1);

      expect(resposta.status).toBe(201);
      expect(resposta.body.dataDevolucaoPrevista).toBe(diasDepoisDeHoje(14));
    });

    it('tira um exemplar do estoque (RN04)', async () => {
      await cadastrarLivro(); // 3 exemplares
      await cadastrarUsuario();

      await emprestar(1, 1);

      expect(await disponiveis(1)).toBe(2);
    });

    it('ignora datas e status enviados pelo cliente', async () => {
      await cadastrarLivro();
      await cadastrarUsuario();

      const resposta = await request(app).post('/emprestimos').send({
        usuarioId: 1,
        livroId: 1,
        dataDevolucaoPrevista: '2030-01-01T00:00:00.000Z',
        status: 'DEVOLVIDO',
      });

      expect(resposta.status).toBe(201);
      expect(resposta.body).toMatchObject({
        dataDevolucaoPrevista: diasDepoisDeHoje(7),
        status: 'ATIVO',
      });
    });

    it('responde 400 apontando cada campo inválido', async () => {
      const resposta = await request(app)
        .post('/emprestimos')
        .send({ usuarioId: '1', livroId: 1.5 });

      expect(resposta.status).toBe(400);
      expect(resposta.body.erro).toBe('ValidationError');
      expect(resposta.body.detalhes).toEqual([
        {
          campo: 'usuarioId',
          local: 'body',
          mensagem: expect.stringContaining('esperava um número'),
        },
        { campo: 'livroId', local: 'body', mensagem: 'Deve ser um número inteiro positivo' },
      ]);
    });

    it('sem corpo, responde 400 com os dois campos obrigatórios', async () => {
      const resposta = await request(app).post('/emprestimos');

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'usuarioId', local: 'body', mensagem: 'Campo obrigatório' },
        { campo: 'livroId', local: 'body', mensagem: 'Campo obrigatório' },
      ]);
    });

    it('responde 404 para usuário inexistente', async () => {
      await cadastrarLivro();

      const resposta = await emprestar(9, 1);

      expect(resposta.status).toBe(404);
      expect(resposta.body).toEqual({
        erro: 'NotFoundError',
        mensagem: 'Usuário 9 não encontrado',
        detalhes: [],
      });
    });

    it('responde 404 para livro inexistente', async () => {
      await cadastrarUsuario();

      const resposta = await emprestar(1, 9);

      expect(resposta.status).toBe(404);
      expect(resposta.body.mensagem).toBe('Livro 9 não encontrado');
    });

    it('responde 422 quando o livro não tem exemplar disponível (RN05)', async () => {
      await cadastrarLivro({ quantidadeTotal: 1 });
      await cadastrarUsuario();
      await cadastrarProfessor();
      await emprestar(1, 1);

      const resposta = await emprestar(2, 1);

      expect(resposta.status).toBe(422);
      expect(resposta.body).toEqual({
        erro: 'BusinessRuleError',
        mensagem: 'O livro "Código Limpo" não tem exemplares disponíveis',
        detalhes: [],
      });
    });

    it('responde 422 para quem já tem 3 empréstimos em aberto, sem mexer no estoque (RN01)', async () => {
      await cadastrarLivro({ quantidadeTotal: 5 });
      await cadastrarUsuario();
      for (let vez = 1; vez <= 3; vez += 1) {
        await emprestar(1, 1);
      }

      const resposta = await emprestar(1, 1);

      expect(resposta.status).toBe(422);
      expect(resposta.body.mensagem).toBe(
        'O usuário já tem 3 empréstimos em aberto, o máximo permitido',
      );
      expect(await disponiveis(1)).toBe(2);
    });

    it('responde 500 sem expor detalhes quando a gravação falha', async () => {
      await cadastrarLivro();
      await cadastrarUsuario();
      jest
        .spyOn(repositories.emprestimoRepository, 'registrarEmprestimo')
        .mockRejectedValue(new Error('disco cheio'));

      const resposta = await emprestar(1, 1);

      expect(resposta.status).toBe(500);
      expect(resposta.body).toEqual({
        erro: 'InternalServerError',
        mensagem: 'Erro interno do servidor',
        detalhes: [],
      });
    });

    describe('RN03: usuário com empréstimo atrasado', () => {
      beforeEach(async () => {
        await cadastrarLivro();
        await cadastrarUsuario();
        await emprestar(1, 1); // aluno: devolução prevista para daqui a 7 dias
      });

      it('ainda pode pegar outro livro no momento em que o prazo vence', async () => {
        passarDias(7);

        expect((await emprestar(1, 1)).status).toBe(201);
      });

      it('não pode pegar outro livro depois do prazo', async () => {
        passarDias(8);

        const resposta = await emprestar(1, 1);

        expect(resposta.status).toBe(422);
        expect(resposta.body).toEqual({
          erro: 'BusinessRuleError',
          mensagem: 'Usuário possui empréstimo atrasado',
          detalhes: [],
        });
      });

      it('volta a pegar livros depois de devolver o atrasado', async () => {
        passarDias(8);
        await devolver(1);

        expect((await emprestar(1, 1)).status).toBe(201);
      });
    });
  });

  describe('GET /emprestimos', () => {
    // Situação 10 dias depois dos empréstimos:
    // 1: aluno com "Código Limpo", venceu no dia 7 -> ATRASADO
    // 2: professor com "Domain-Driven Design", vence no dia 14 -> ATIVO
    // 3: professor com "Código Limpo", devolvido no mesmo dia -> DEVOLVIDO
    beforeEach(async () => {
      await cadastrarLivro();
      await cadastrarLivro({
        titulo: 'Domain-Driven Design',
        autor: 'Eric Evans',
        isbn: '9780321125217',
      });
      await cadastrarUsuario();
      await cadastrarProfessor();
      await emprestar(1, 1);
      await emprestar(2, 2);
      await emprestar(2, 1);
      await devolver(3);
      passarDias(10);
    });

    const listar = (filtros = {}) => request(app).get('/emprestimos').query(filtros);

    it('lista todos os empréstimos com o status do dia', async () => {
      const resposta = await listar();

      expect(resposta.status).toBe(200);
      expect(resposta.body.map(({ id, status }) => [id, status])).toEqual([
        [1, 'ATRASADO'],
        [2, 'ATIVO'],
        [3, 'DEVOLVIDO'],
      ]);
    });

    it.each([
      [{ status: 'ATRASADO' }, [1]],
      [{ status: 'ATIVO' }, [2]],
      [{ status: 'DEVOLVIDO' }, [3]],
      [{ usuarioId: 2 }, [2, 3]],
      [{ livroId: 1 }, [1, 3]],
      [{ usuarioId: 2, status: 'ATIVO' }, [2]],
      [{ usuarioId: 99 }, []],
    ])('filtra por %j', async (filtros, ids) => {
      const resposta = await listar(filtros);

      expect(resposta.status).toBe(200);
      expect(resposta.body.map((emprestimo) => emprestimo.id)).toEqual(ids);
    });

    it.each(['PERDIDO', 'ativo'])('responde 400 para o status %s', async (status) => {
      const resposta = await listar({ status });

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'status', local: 'query', mensagem: expect.stringContaining('ATIVO') },
      ]);
    });

    it('responde 400 para ids de filtro inválidos', async () => {
      const resposta = await listar({ usuarioId: 'abc', livroId: 0 });

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'usuarioId', local: 'query', mensagem: 'Deve ser um número inteiro positivo' },
        { campo: 'livroId', local: 'query', mensagem: 'Deve ser um número inteiro positivo' },
      ]);
    });
  });

  describe('GET /emprestimos/:id', () => {
    it('devolve o empréstimo com o status do dia', async () => {
      await cadastrarLivro();
      await cadastrarUsuario();
      await emprestar(1, 1);

      const noPrazo = await request(app).get('/emprestimos/1');
      passarDias(8);
      const atrasado = await request(app).get('/emprestimos/1');

      expect(noPrazo.status).toBe(200);
      expect(noPrazo.body).toMatchObject({ id: 1, status: 'ATIVO' });
      expect(atrasado.body).toMatchObject({ id: 1, status: 'ATRASADO' });
    });

    it('responde 404 para empréstimo inexistente', async () => {
      const resposta = await request(app).get('/emprestimos/42');

      expect(resposta.status).toBe(404);
      expect(resposta.body).toEqual({
        erro: 'NotFoundError',
        mensagem: 'Empréstimo 42 não encontrado',
        detalhes: [],
      });
    });

    it.each(['abc', '0'])('responde 400 para o id %s', async (id) => {
      const resposta = await request(app).get(`/emprestimos/${id}`);

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'id', local: 'params', mensagem: MENSAGEM_ID },
      ]);
    });
  });

  describe('PATCH /emprestimos/:id/devolucao', () => {
    beforeEach(async () => {
      await cadastrarLivro(); // 3 exemplares
      await cadastrarUsuario();
      await emprestar(1, 1);
    });

    it('registra a devolução com a data de hoje e repõe o exemplar (RN04)', async () => {
      passarDias(3);

      const resposta = await devolver(1);

      expect(resposta.status).toBe(200);
      expect(resposta.body).toMatchObject({
        id: 1,
        status: 'DEVOLVIDO',
        dataDevolucao: diasDepoisDeHoje(3),
      });
      expect(await disponiveis(1)).toBe(3);
    });

    it('aceita a devolução de um empréstimo atrasado', async () => {
      passarDias(10);

      const resposta = await devolver(1);

      expect(resposta.status).toBe(200);
      expect(resposta.body.status).toBe('DEVOLVIDO');
    });

    it('responde 422 ao devolver de novo, sem repor outro exemplar (RN06)', async () => {
      await devolver(1);

      const resposta = await devolver(1);

      expect(resposta.status).toBe(422);
      expect(resposta.body).toEqual({
        erro: 'BusinessRuleError',
        mensagem: 'Este empréstimo já foi devolvido',
        detalhes: [],
      });
      expect(await disponiveis(1)).toBe(3);
    });

    it('responde 404 para empréstimo inexistente', async () => {
      const resposta = await devolver(42);

      expect(resposta.status).toBe(404);
      expect(resposta.body.mensagem).toBe('Empréstimo 42 não encontrado');
    });

    it('responde 400 para id inválido', async () => {
      const resposta = await devolver('abc');

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'id', local: 'params', mensagem: MENSAGEM_ID },
      ]);
    });
  });
});
