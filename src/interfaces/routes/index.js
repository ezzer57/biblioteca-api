const { Router } = require('express');
const { buildLivroRoutes } = require('./livroRoutes');
const { buildUsuarioRoutes } = require('./usuarioRoutes');

/**
 * Reúne as rotas de todos os recursos da API. Cada recurso tem seu arquivo nesta pasta e
 * recebe o controller já montado pelo container.
 *
 * @param {{ livroController: object, usuarioController: object }} container dependências
 *   montadas em src/container.js
 * @returns {import('express').Router}
 */
function buildRoutes(container) {
  const router = Router();

  router.use(buildLivroRoutes(container.livroController));
  router.use(buildUsuarioRoutes(container.usuarioController));

  return router;
}

module.exports = { buildRoutes };
