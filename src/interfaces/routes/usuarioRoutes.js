const { Router } = require('express');
const { validate } = require('../middlewares/validate');
const { idParamsSchema } = require('../validators/comum');
const { usuarioBodySchema, listarUsuariosQuerySchema } = require('../validators/usuarioValidator');

/**
 * Rotas de usuários. Cada rota valida a entrada antes de chegar ao controller. Os comentários
 * dentro de cada rota a documentam em /api-docs (veja a explicação em livroRoutes.js).
 *
 * @param {import('../controllers/UsuarioController')} usuarioController
 * @returns {import('express').Router}
 */
function buildUsuarioRoutes(usuarioController) {
  const router = Router();

  router.get(
    '/usuarios',
    /*
      #swagger.tags = ['Usuários']
      #swagger.summary = 'Lista os usuários'
      #swagger.description = 'Filtros opcionais e combináveis: trecho do nome e tipo de usuário.'
      #swagger.parameters['$ref'] = ['#/components/parameters/FiltroNome', '#/components/parameters/FiltroTipo']
      #swagger.responses[200] = { $ref: '#/components/responses/ListaDeUsuarios' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroNosFiltros' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ query: listarUsuariosQuerySchema }),
    usuarioController.listar,
  );

  router.get(
    '/usuarios/:id',
    /*
      #swagger.tags = ['Usuários']
      #swagger.summary = 'Busca um usuário pelo id'
      #swagger.description = 'Devolve os dados do usuário, incluindo o tipo, que define o prazo dos empréstimos.'
      #swagger.parameters['id'] = { description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[200] = { $ref: '#/components/responses/Usuario' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/UsuarioNaoEncontrado' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    usuarioController.buscar,
  );

  router.post(
    '/usuarios',
    /*
      #swagger.tags = ['Usuários']
      #swagger.summary = 'Cadastra um usuário'
      #swagger.description = 'Matrícula e e-mail não podem repetir (RN07). O e-mail é guardado em minúsculas.'
      #swagger.requestBody = { $ref: '#/components/requestBodies/UsuarioEntrada' }
      #swagger.responses[201] = { $ref: '#/components/responses/UsuarioCriado' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoUsuario' }
      #swagger.responses[409] = { $ref: '#/components/responses/MatriculaOuEmailRepetido' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ body: usuarioBodySchema }),
    usuarioController.criar,
  );

  router.put(
    '/usuarios/:id',
    /*
      #swagger.tags = ['Usuários']
      #swagger.summary = 'Atualiza todos os dados de um usuário'
      #swagger.description = 'Substitui nome, matrícula, e-mail e tipo. Mudar o tipo não altera o prazo dos empréstimos já feitos.'
      #swagger.parameters['id'] = { description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.requestBody = { $ref: '#/components/requestBodies/UsuarioEntrada' }
      #swagger.responses[200] = { $ref: '#/components/responses/Usuario' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoUsuario' }
      #swagger.responses[404] = { $ref: '#/components/responses/UsuarioNaoEncontrado' }
      #swagger.responses[409] = { $ref: '#/components/responses/MatriculaOuEmailRepetido' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema, body: usuarioBodySchema }),
    usuarioController.atualizar,
  );

  router.delete(
    '/usuarios/:id',
    /*
      #swagger.tags = ['Usuários']
      #swagger.summary = 'Remove um usuário'
      #swagger.description = 'Só remove usuários sem empréstimos registrados, mesmo os já devolvidos (RN08).'
      #swagger.parameters['id'] = { description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[204] = { $ref: '#/components/responses/SemConteudo' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/UsuarioNaoEncontrado' }
      #swagger.responses[409] = { $ref: '#/components/responses/UsuarioComEmprestimos' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    usuarioController.remover,
  );

  return router;
}

module.exports = { buildUsuarioRoutes };
