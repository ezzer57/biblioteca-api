const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer } = require('../../src/container');

describe('Aplicação HTTP', () => {
  const app = createApp(buildContainer());

  it('GET /health responde 200 com status ok', async () => {
    const resposta = await request(app).get('/health');

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ status: 'ok' });
  });
});
