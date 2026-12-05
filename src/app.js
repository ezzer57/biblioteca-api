const express = require('express');
const { buildRoutes } = require('./interfaces/routes');

/**
 * Cria a aplicação Express sem subir o servidor.
 *
 * Separar a criação da app (app.js) do listen (server.js) permite que os testes de
 * integração usem a app direto com o Supertest, sem abrir porta.
 *
 * @param {object} container dependências montadas em src/container.js
 * @returns {import('express').Express}
 */
function createApp(container) {
  const app = express();

  app.use(express.json());

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(buildRoutes(container));

  // Fase 1: middlewares de rota não encontrada (404) e de tratamento de erros, sempre por último.
  // Fase 3: documentação Swagger em /api-docs.

  return app;
}

module.exports = { createApp };
