const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer, criarRepositoriesEmMemoria } = require('../../src/container');

describe('Aplicação HTTP', () => {
  let app;
  let repositories;

  beforeEach(() => {
    repositories = criarRepositoriesEmMemoria();
    app = createApp(buildContainer({ repositories }));
  });

  it('GET /health responde 200 com status ok', async () => {
    const resposta = await request(app).get('/health');

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ status: 'ok' });
  });

  it('rota inexistente responde 404 no formato padrão de erro', async () => {
    const resposta = await request(app).get('/nao-existe');

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: 'NotFoundError',
      mensagem: 'Rota GET /nao-existe não encontrada',
      detalhes: [],
    });
  });

  it('JSON malformado no corpo responde 400', async () => {
    const resposta = await request(app)
      .post('/livros')
      .set('Content-Type', 'application/json')
      .send('{"titulo": ');

    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({
      erro: 'ValidationError',
      mensagem: 'O corpo da requisição não é um JSON válido',
      detalhes: [],
    });
  });

  it('corpo acima do limite do express.json() responde 413', async () => {
    const resposta = await request(app)
      .post('/livros')
      .send({ titulo: 'x'.repeat(200 * 1024) });

    expect(resposta.status).toBe(413);
    expect(resposta.body).toMatchObject({ erro: 'PayloadTooLargeError', detalhes: [] });
  });

  it('erro inesperado responde 500 com mensagem genérica', async () => {
    jest
      .spyOn(repositories.livroRepository, 'listar')
      .mockRejectedValue(new Error('banco fora do ar'));

    const resposta = await request(app).get('/livros');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: 'InternalServerError',
      mensagem: 'Erro interno do servidor',
      detalhes: [],
    });
  });
});
