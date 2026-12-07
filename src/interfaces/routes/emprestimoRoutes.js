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
 * Os comentários dentro de cada rota a documentam em /api-docs (veja a explicação em livroRoutes.js).
 *
 * @param {import('../controllers/EmprestimoController')} emprestimoController
 * @returns {import('express').Router}
 */
function buildEmprestimoRoutes(emprestimoController) {
  const router = Router();

  router.get(
    '/emprestimos',
    /*
      #swagger.tags = ['Empréstimos']
      #swagger.summary = 'Lista os empréstimos'
      #swagger.description = 'O status de cada empréstimo é calculado para hoje: um empréstimo em aberto cuja devolução prevista já passou aparece como ATRASADO. Filtros opcionais e combináveis.'
      #swagger.parameters['$ref'] = [
        '#/components/parameters/FiltroStatus',
        '#/components/parameters/FiltroUsuarioId',
        '#/components/parameters/FiltroLivroId'
      ]
      #swagger.responses[200] = { $ref: '#/components/responses/ListaDeEmprestimos' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroNosFiltros' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ query: listarEmprestimosQuerySchema }),
    emprestimoController.listar,
  );

  router.get(
    '/emprestimos/:id',
    /*
      #swagger.tags = ['Empréstimos']
      #swagger.summary = 'Busca um empréstimo pelo id'
      #swagger.description = 'Devolve o empréstimo com o status calculado para hoje (pode estar ATRASADO).'
      #swagger.parameters['id'] = { description: 'Id do empréstimo', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[200] = { $ref: '#/components/responses/Emprestimo' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/EmprestimoNaoEncontrado' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    emprestimoController.buscar,
  );

  router.post(
    '/emprestimos',
    /*
      #swagger.tags = ['Empréstimos']
      #swagger.summary = 'Empresta um livro a um usuário'
      #swagger.description = 'Confere, nesta ordem: o usuário e o livro existem; o usuário não tem empréstimo atrasado (RN03); tem menos de 3 em aberto (RN01); o livro tem exemplar disponível (RN05). O prazo depende do tipo de usuário (RN02): 7 dias para aluno e 14 para professor. Um exemplar sai do estoque (RN04).'
      #swagger.requestBody = { $ref: '#/components/requestBodies/EmprestimoEntrada' }
      #swagger.responses[201] = { $ref: '#/components/responses/EmprestimoCriado' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoEmprestimo' }
      #swagger.responses[404] = { $ref: '#/components/responses/UsuarioOuLivroNaoEncontrado' }
      #swagger.responses[422] = { $ref: '#/components/responses/EmprestimoRecusado' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ body: emprestimoBodySchema }),
    emprestimoController.realizar,
  );

  router.patch(
    '/emprestimos/:id/devolucao',
    /*
      #swagger.tags = ['Empréstimos']
      #swagger.summary = 'Registra a devolução'
      #swagger.description = 'Sem corpo. Marca o empréstimo como DEVOLVIDO com a data de hoje e devolve o exemplar ao estoque (RN04). Empréstimos atrasados também são aceitos. Cada empréstimo só pode ser devolvido uma vez (RN06).'
      #swagger.parameters['id'] = { description: 'Id do empréstimo', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[200] = { $ref: '#/components/responses/EmprestimoDevolvido' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/EmprestimoNaoEncontrado' }
      #swagger.responses[422] = { $ref: '#/components/responses/EmprestimoJaDevolvido' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    emprestimoController.devolver,
  );

  return router;
}

module.exports = { buildEmprestimoRoutes };
