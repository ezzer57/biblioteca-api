const { Router } = require('express');
const { validate } = require('../middlewares/validate');
const { idParamsSchema } = require('../validators/comum');
const { livroBodySchema, listarLivrosQuerySchema } = require('../validators/livroValidator');

/**
 * Rotas de livros. Cada rota valida a entrada antes de chegar ao controller.
 *
 * @param {import('../controllers/LivroController')} livroController
 * @returns {import('express').Router}
 */
function buildLivroRoutes(livroController) {
  const router = Router();

  router.get('/livros', validate({ query: listarLivrosQuerySchema }), livroController.listar);
  router.get('/livros/:id', validate({ params: idParamsSchema }), livroController.buscar);
  router.post('/livros', validate({ body: livroBodySchema }), livroController.criar);
  router.put(
    '/livros/:id',
    validate({ params: idParamsSchema, body: livroBodySchema }),
    livroController.atualizar,
  );
  router.delete('/livros/:id', validate({ params: idParamsSchema }), livroController.remover);

  return router;
}

module.exports = { buildLivroRoutes };
