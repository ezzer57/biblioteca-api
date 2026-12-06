const { Router } = require('express');
const { validate } = require('../middlewares/validate');
const { idParamsSchema } = require('../validators/comum');
const {
  emprestimoBodySchema,
  listarEmprestimosQuerySchema,
} = require('../validators/emprestimoValidator');

/**
 * Rotas de empréstimos. A devolução é um PATCH em `/emprestimos/:id/devolucao` porque altera
 * parte de um empréstimo que já existe (status e data da devolução), sem criar outro recurso.
 *
 * @param {import('../controllers/EmprestimoController')} emprestimoController
 * @returns {import('express').Router}
 */
function buildEmprestimoRoutes(emprestimoController) {
  const router = Router();

  router.get(
    '/emprestimos',
    validate({ query: listarEmprestimosQuerySchema }),
    emprestimoController.listar,
  );
  router.get('/emprestimos/:id', validate({ params: idParamsSchema }), emprestimoController.buscar);
  router.post(
    '/emprestimos',
    validate({ body: emprestimoBodySchema }),
    emprestimoController.realizar,
  );
  router.patch(
    '/emprestimos/:id/devolucao',
    validate({ params: idParamsSchema }),
    emprestimoController.devolver,
  );

  return router;
}

module.exports = { buildEmprestimoRoutes };
