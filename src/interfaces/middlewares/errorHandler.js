const {
  ValidationError,
  NotFoundError,
  ConflictError,
  BusinessRuleError,
} = require('../../domain/errors');

/**
 * Status HTTP de cada erro de domínio. O domínio descreve o problema em termos do negócio e
 * não sabe nada de HTTP; esta tabela é o único lugar que liga um lado ao outro.
 */
const STATUS_POR_ERRO = [
  [ValidationError, 400],
  [NotFoundError, 404],
  [ConflictError, 409],
  [BusinessRuleError, 422],
];

function statusDoErro(erro) {
  for (const [ClasseDoErro, status] of STATUS_POR_ERRO) {
    if (erro instanceof ClasseDoErro) {
      return status;
    }
  }
  return null;
}

/**
 * Middleware de erros: transforma qualquer erro na resposta JSON padrão
 * `{ erro, mensagem, detalhes }`. O Express o reconhece como tratador de erros por ter
 * 4 parâmetros, e ele precisa ser o último `app.use`.
 *
 * @type {import('express').ErrorRequestHandler}
 */
function errorHandler(erro, req, res, next) {
  // Se a resposta já começou a ser enviada, só o tratador padrão do Express consegue encerrá-la.
  if (res.headersSent) {
    return next(erro);
  }

  const status = statusDoErro(erro);
  if (status) {
    return res.status(status).json({
      erro: erro.name,
      mensagem: erro.message,
      detalhes: erro.detalhes ?? [],
    });
  }

  // JSON malformado no corpo: o express.json() falha antes de a requisição chegar às rotas.
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({
      erro: 'ValidationError',
      mensagem: 'O corpo da requisição não é um JSON válido',
      detalhes: [],
    });
  }

  // Outros erros do Express que já trazem um status 4xx (ex.: 413, corpo grande demais).
  if (erro.expose && erro.status >= 400 && erro.status < 500) {
    return res.status(erro.status).json({ erro: erro.name, mensagem: erro.message, detalhes: [] });
  }

  // Erro inesperado: vai para o log, mas o cliente não vê detalhes internos.
  if (process.env.NODE_ENV !== 'test') {
    console.error(erro);
  }
  return res.status(500).json({
    erro: 'InternalServerError',
    mensagem: 'Erro interno do servidor',
    detalhes: [],
  });
}

module.exports = { errorHandler };
