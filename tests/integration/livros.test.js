const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer, criarRepositoriesEmMemoria } = require('../../src/container');
const { dadosDeLivro, dadosDeUsuario } = require('../helpers/dados');
const { registrarEmprestimo } = require('../helpers/emprestimos');

const MENSAGEM_ID = 'O id deve ser um número inteiro positivo';

// A app é a de verdade (rotas, validação, casos de uso, errorHandler); só os repositories são
// os em memória, recriados vazios a cada teste.
describe('API de livros', () => {
  let app;
  let repositories;

  beforeEach(() => {
    repositories = criarRepositoriesEmMemoria();
    app = createApp(buildContainer({ repositories }));
  });

  const cadastrarLivro = (dados = dadosDeLivro()) => request(app).post('/livros').send(dados);
  const cadastrarUsuario = () => request(app).post('/usuarios').send(dadosDeUsuario());

  describe('POST /livros', () => {
    it('cadastra o livro e responde 201 com o endereço dele', async () => {
      const resposta = await cadastrarLivro(dadosDeLivro({ titulo: '  Código Limpo  ' }));

      expect(resposta.status).toBe(201);
      expect(resposta.headers.location).toBe('/livros/1');
      expect(resposta.body).toEqual({ id: 1, ...dadosDeLivro(), quantidadeDisponivel: 3 });
    });

    it('ignora a quantidade disponível enviada pelo cliente', async () => {
      const resposta = await cadastrarLivro(dadosDeLivro({ quantidadeDisponivel: 99 }));

      expect(resposta.status).toBe(201);
      expect(resposta.body.quantidadeDisponivel).toBe(3);
    });

    it('aceita ISBN-10 terminado em X e guarda o X maiúsculo', async () => {
      const resposta = await cadastrarLivro(dadosDeLivro({ isbn: '032112521x' }));

      expect(resposta.status).toBe(201);
      expect(resposta.body.isbn).toBe('032112521X');
    });

    it('responde 400 apontando cada campo inválido', async () => {
      const resposta = await cadastrarLivro({ titulo: '', isbn: '978-85', quantidadeTotal: 0 });

      expect(resposta.status).toBe(400);
      expect(resposta.body.erro).toBe('ValidationError');
      expect(resposta.body.detalhes).toEqual([
        { campo: 'titulo', local: 'body', mensagem: 'Não pode ficar vazio' },
        { campo: 'autor', local: 'body', mensagem: 'Campo obrigatório' },
        { campo: 'isbn', local: 'body', mensagem: expect.stringContaining('10 ou 13 dígitos') },
        { campo: 'categoria', local: 'body', mensagem: 'Campo obrigatório' },
        { campo: 'quantidadeTotal', local: 'body', mensagem: 'Deve ser no mínimo 1' },
      ]);
    });

    it('responde 400 para quantidade em texto ou fracionária', async () => {
      const comTexto = await cadastrarLivro(dadosDeLivro({ quantidadeTotal: '3' }));
      const fracionaria = await cadastrarLivro(dadosDeLivro({ quantidadeTotal: 1.5 }));

      expect(comTexto.status).toBe(400);
      expect(fracionaria.status).toBe(400);
      expect(fracionaria.body.detalhes).toEqual([
        { campo: 'quantidadeTotal', local: 'body', mensagem: 'Deve ser um número inteiro' },
      ]);
    });

    it('sem corpo, responde 400 com todos os campos obrigatórios', async () => {
      const resposta = await request(app).post('/livros');

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toHaveLength(5);
    });

    it('responde 400 quando o corpo não é um objeto', async () => {
      const resposta = await request(app).post('/livros').send([dadosDeLivro()]);

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'body', local: 'body', mensagem: expect.stringContaining('esperava um objeto') },
      ]);
    });

    it('responde 409 para ISBN já cadastrado (RN07)', async () => {
      await cadastrarLivro();

      const resposta = await cadastrarLivro(dadosDeLivro({ titulo: 'Outro título' }));

      expect(resposta.status).toBe(409);
      expect(resposta.body).toEqual({
        erro: 'ConflictError',
        mensagem: 'Já existe um livro com o ISBN 9788576082675',
        detalhes: [],
      });
    });
  });

  describe('GET /livros', () => {
    beforeEach(async () => {
      await cadastrarLivro();
      await cadastrarLivro(
        dadosDeLivro({
          titulo: 'Domain-Driven Design',
          autor: 'Eric Evans',
          isbn: '9780321125217',
          categoria: 'Arquitetura de software',
        }),
      );
    });

    it('lista todos os livros', async () => {
      const resposta = await request(app).get('/livros');

      expect(resposta.status).toBe(200);
      expect(resposta.body.map((livro) => livro.titulo)).toEqual([
        'Código Limpo',
        'Domain-Driven Design',
      ]);
    });

    it.each([
      ['titulo', 'código', 'Código Limpo'],
      ['autor', 'EVANS', 'Domain-Driven Design'],
      ['categoria', 'arquitetura', 'Domain-Driven Design'],
    ])('filtra por trecho de %s, sem diferenciar maiúsculas', async (campo, trecho, titulo) => {
      const resposta = await request(app)
        .get('/livros')
        .query({ [campo]: trecho });

      expect(resposta.status).toBe(200);
      expect(resposta.body.map((livro) => livro.titulo)).toEqual([titulo]);
    });

    it('devolve lista vazia quando nada combina com o filtro', async () => {
      const resposta = await request(app).get('/livros').query({ titulo: 'inexistente' });

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual([]);
    });

    it('responde 400 para filtro repetido na query string', async () => {
      const resposta = await request(app).get('/livros?titulo=limpo&titulo=design');

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        expect.objectContaining({ campo: 'titulo', local: 'query' }),
      ]);
    });
  });

  describe('GET /livros/:id', () => {
    it('devolve o livro', async () => {
      await cadastrarLivro();

      const resposta = await request(app).get('/livros/1');

      expect(resposta.status).toBe(200);
      expect(resposta.body).toMatchObject({ id: 1, titulo: 'Código Limpo' });
    });

    it('responde 404 para livro inexistente', async () => {
      const resposta = await request(app).get('/livros/42');

      expect(resposta.status).toBe(404);
      expect(resposta.body).toEqual({
        erro: 'NotFoundError',
        mensagem: 'Livro 42 não encontrado',
        detalhes: [],
      });
    });

    it.each(['abc', '0', '-1', '1.5', '99999999999'])('responde 400 para o id %s', async (id) => {
      const resposta = await request(app).get(`/livros/${id}`);

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'id', local: 'params', mensagem: MENSAGEM_ID },
      ]);
    });
  });

  describe('PUT /livros/:id', () => {
    it('substitui os dados e recalcula os disponíveis', async () => {
      await cadastrarLivro(); // 3 exemplares
      await cadastrarUsuario();
      await registrarEmprestimo(repositories, { livroId: 1, usuarioId: 1 });

      const resposta = await request(app)
        .put('/livros/1')
        .send(dadosDeLivro({ autor: 'Uncle Bob', quantidadeTotal: 5 }));

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual({
        id: 1,
        ...dadosDeLivro({ autor: 'Uncle Bob', quantidadeTotal: 5 }),
        quantidadeDisponivel: 4,
      });
    });

    it('responde 422 quando o total fica menor que os exemplares emprestados', async () => {
      await cadastrarLivro(dadosDeLivro({ quantidadeTotal: 2 }));
      await cadastrarUsuario();
      await registrarEmprestimo(repositories, { livroId: 1, usuarioId: 1 });
      await registrarEmprestimo(repositories, { livroId: 1, usuarioId: 1 });

      const resposta = await request(app)
        .put('/livros/1')
        .send(dadosDeLivro({ quantidadeTotal: 1 }));

      expect(resposta.status).toBe(422);
      expect(resposta.body).toEqual({
        erro: 'BusinessRuleError',
        mensagem: 'A quantidade total não pode ser menor que os 2 exemplares emprestados',
        detalhes: [],
      });
    });

    it('responde 409 para o ISBN de outro livro (RN07)', async () => {
      await cadastrarLivro();
      await cadastrarLivro(dadosDeLivro({ titulo: 'Arquitetura Limpa', isbn: '9788550804606' }));

      const resposta = await request(app)
        .put('/livros/2')
        .send(dadosDeLivro({ titulo: 'Arquitetura Limpa' }));

      expect(resposta.status).toBe(409);
      expect(resposta.body.erro).toBe('ConflictError');
    });

    it('responde 404 para livro inexistente', async () => {
      const resposta = await request(app).put('/livros/42').send(dadosDeLivro());

      expect(resposta.status).toBe(404);
    });

    it('responde 400 para id e corpo inválidos, apontando os dois', async () => {
      const resposta = await request(app).put('/livros/abc').send({});

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual(
        expect.arrayContaining([
          { campo: 'id', local: 'params', mensagem: MENSAGEM_ID },
          { campo: 'titulo', local: 'body', mensagem: 'Campo obrigatório' },
        ]),
      );
    });
  });

  describe('DELETE /livros/:id', () => {
    it('remove o livro e responde 204 sem corpo', async () => {
      await cadastrarLivro();

      const resposta = await request(app).delete('/livros/1');

      expect(resposta.status).toBe(204);
      expect(resposta.text).toBe('');
      expect((await request(app).get('/livros/1')).status).toBe(404);
    });

    it('responde 404 para livro inexistente', async () => {
      const resposta = await request(app).delete('/livros/42');

      expect(resposta.status).toBe(404);
    });

    it('responde 409 para livro com empréstimos registrados (RN08)', async () => {
      await cadastrarLivro();
      await cadastrarUsuario();
      await registrarEmprestimo(repositories, { livroId: 1, usuarioId: 1 });

      const resposta = await request(app).delete('/livros/1');

      expect(resposta.status).toBe(409);
      expect(resposta.body.mensagem).toBe(
        'O livro 1 tem empréstimos registrados e não pode ser removido',
      );
    });
  });
});
