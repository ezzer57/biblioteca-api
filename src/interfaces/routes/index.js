const { Router } = require('express');

/**
 * Reúne as rotas de todos os recursos da API.
 *
 * Cada recurso terá seu próprio arquivo nesta pasta, recebendo o controller já montado
 * pelo container. Exemplo do que entra aqui na Fase 1:
 *
 *   router.use(buildLivroRoutes(container.livroController));
 *
 * @param {object} _container dependências montadas em src/container.js (usadas a partir da Fase 1)
 * @returns {import('express').Router}
 */
function buildRoutes(_container) {
  const router = Router();
  return router;
}

module.exports = { buildRoutes };
