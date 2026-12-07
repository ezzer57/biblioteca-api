const { Router } = require('express');
const { validate } = require('../middlewares/validate');
const { idParamsSchema } = require('../validators/comum');
const { livroBodySchema, listarLivrosQuerySchema } = require('../validators/livroValidator');

/**
 * Rotas de livros. Cada rota valida a entrada antes de chegar ao controller.
 *
 * Os comentários dentro de cada rota a documentam em /api-docs: o swagger-autogen os lê ao rodar
 * `npm run swagger`. Exemplos e mensagens de erro ficam em scripts/swagger/documento.js.
 *
 * @param {import('../controllers/LivroController')} livroController
 * @returns {import('express').Router}
 */
function buildLivroRoutes(livroController) {
  const router = Router();

  router.get(
    '/livros',
    /*
      #swagger.tags = ['Livros']
      #swagger.summary = 'Lista os livros'
      #swagger.description = 'Filtros opcionais e combináveis. Cada um procura um trecho do texto, sem diferenciar maiúsculas.'
      #swagger.parameters['$ref'] = [
        '#/components/parameters/FiltroTitulo',
        '#/components/parameters/FiltroAutor',
        '#/components/parameters/FiltroCategoria'
      ]
      #swagger.responses[200] = { $ref: '#/components/responses/ListaDeLivros' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroNosFiltros' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ query: listarLivrosQuerySchema }),
    livroController.listar,
  );

  router.get(
    '/livros/:id',
    /*
      #swagger.tags = ['Livros']
      #swagger.summary = 'Busca um livro pelo id'
      #swagger.description = 'Inclui quantos exemplares estão disponíveis agora.'
      #swagger.parameters['id'] = { description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[200] = { $ref: '#/components/responses/Livro' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/LivroNaoEncontrado' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    livroController.buscar,
  );

  router.post(
    '/livros',
    /*
      #swagger.tags = ['Livros']
      #swagger.summary = 'Cadastra um livro'
      #swagger.description = 'A quantidade disponível começa igual à total. O ISBN não pode repetir (RN07).'
      #swagger.requestBody = { $ref: '#/components/requestBodies/LivroEntrada' }
      #swagger.responses[201] = { $ref: '#/components/responses/LivroCriado' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoLivro' }
      #swagger.responses[409] = { $ref: '#/components/responses/IsbnRepetido' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ body: livroBodySchema }),
    livroController.criar,
  );

  router.put(
    '/livros/:id',
    /*
      #swagger.tags = ['Livros']
      #swagger.summary = 'Atualiza todos os dados de um livro'
      #swagger.description = 'Substitui título, autor, ISBN, categoria e quantidade total. A quantidade disponível é recalculada a partir dos exemplares emprestados, e a total não pode ficar menor que eles.'
      #swagger.parameters['id'] = { description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.requestBody = { $ref: '#/components/requestBodies/LivroEntrada' }
      #swagger.responses[200] = { $ref: '#/components/responses/Livro' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoLivro' }
      #swagger.responses[404] = { $ref: '#/components/responses/LivroNaoEncontrado' }
      #swagger.responses[409] = { $ref: '#/components/responses/IsbnRepetido' }
      #swagger.responses[422] = { $ref: '#/components/responses/TotalMenorQueEmprestados' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema, body: livroBodySchema }),
    livroController.atualizar,
  );

  router.delete(
    '/livros/:id',
    /*
      #swagger.tags = ['Livros']
      #swagger.summary = 'Remove um livro'
      #swagger.description = 'Só remove livros sem empréstimos registrados, mesmo os já devolvidos (RN08).'
      #swagger.parameters['id'] = { description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 } }
      #swagger.responses[204] = { $ref: '#/components/responses/SemConteudo' }
      #swagger.responses[400] = { $ref: '#/components/responses/ErroDeValidacaoId' }
      #swagger.responses[404] = { $ref: '#/components/responses/LivroNaoEncontrado' }
      #swagger.responses[409] = { $ref: '#/components/responses/LivroComEmprestimos' }
      #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' }
    */
    validate({ params: idParamsSchema }),
    livroController.remover,
  );

  return router;
}

module.exports = { buildLivroRoutes };
