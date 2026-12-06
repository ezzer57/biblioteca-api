const { ValidationError } = require('../../domain/errors');

/**
 * Middleware de validação com Zod. Recebe um schema para cada parte da requisição a validar
 * (body, query, params).
 *
 * - Dados válidos: guarda em `req.validado` os dados já tratados (o id convertido em número,
 *   os textos sem espaços nas pontas) e segue para o controller.
 * - Dados inválidos: lança um ValidationError com a lista de problemas, que o errorHandler
 *   devolve como 400.
 *
 * Os dados vão para `req.validado` porque, no Express 5, `req.query` não pode ser substituído.
 *
 * @param {{ body?: import('zod').ZodType, query?: import('zod').ZodType, params?: import('zod').ZodType }} schemas
 * @returns {import('express').RequestHandler}
 */
function validate(schemas) {
  return (req, res, next) => {
    const validado = {};
    const detalhes = [];

    for (const [local, schema] of Object.entries(schemas)) {
      // Sem corpo JSON, o Express 5 deixa req.body undefined. Validar um objeto vazio no lugar
      // aponta cada campo obrigatório que faltou.
      const resultado = schema.safeParse(req[local] ?? {});

      if (resultado.success) {
        validado[local] = resultado.data;
      } else {
        for (const issue of resultado.error.issues) {
          detalhes.push({ campo: issue.path.join('.') || local, local, mensagem: issue.message });
        }
      }
    }

    if (detalhes.length > 0) {
      throw new ValidationError('A requisição tem dados inválidos', detalhes);
    }

    req.validado = validado;
    next();
  };
}

module.exports = { validate };
