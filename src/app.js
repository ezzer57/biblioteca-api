const express = require('express');
const swaggerUi = require('swagger-ui-express');
const documentacao = require('../swagger.json');
const { buildRoutes } = require('./interfaces/routes');
const { notFound } = require('./interfaces/middlewares/notFound');
const { errorHandler } = require('./interfaces/middlewares/errorHandler');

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
    /*
      #swagger.tags = ['Saúde']
      #swagger.summary = 'Verifica se a API está no ar'
      #swagger.description = 'Não consulta o banco: responde assim que o servidor está de pé.'
      #swagger.responses[200] = { $ref: '#/components/responses/Saude' }
    */
    res.status(200).json({ status: 'ok' });
  });

  // Documentação: a interface do Swagger em /api-docs e o documento OpenAPI em /api-docs.json
  // (para importar no Postman, por exemplo). O swagger.json é gerado por `npm run swagger`.
  // Fica antes das rotas da API: registrado depois delas, o swagger-autogen deixa de lê-las.
  app.get('/api-docs.json', (req, res) => {
    // #swagger.ignore = true
    res.status(200).json(documentacao);
  });
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(documentacao, { customSiteTitle: 'Biblioteca API - documentação' }),
  );

  app.use(buildRoutes(container));

  // Sempre por último: rota inexistente (404) e o tratamento de erros, que recebe os erros
  // de tudo o que vem antes.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
