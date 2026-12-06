const { Router } = require('express');
const { validate } = require('../middlewares/validate');
const { idParamsSchema } = require('../validators/comum');
const { usuarioBodySchema, listarUsuariosQuerySchema } = require('../validators/usuarioValidator');

/**
 * Rotas de usuários. Cada rota valida a entrada antes de chegar ao controller.
 *
 * @param {import('../controllers/UsuarioController')} usuarioController
 * @returns {import('express').Router}
 */
function buildUsuarioRoutes(usuarioController) {
  const router = Router();

  router.get('/usuarios', validate({ query: listarUsuariosQuerySchema }), usuarioController.listar);
  router.get('/usuarios/:id', validate({ params: idParamsSchema }), usuarioController.buscar);
  router.post('/usuarios', validate({ body: usuarioBodySchema }), usuarioController.criar);
  router.put(
    '/usuarios/:id',
    validate({ params: idParamsSchema, body: usuarioBodySchema }),
    usuarioController.atualizar,
  );
  router.delete('/usuarios/:id', validate({ params: idParamsSchema }), usuarioController.remover);

  return router;
}

module.exports = { buildUsuarioRoutes };
