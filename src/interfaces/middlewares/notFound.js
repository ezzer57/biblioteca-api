const { NotFoundError } = require('../../domain/errors');

/** Rota inexistente: vira um NotFoundError, que o errorHandler devolve como 404. */
function notFound(req, res, next) {
  next(new NotFoundError(`Rota ${req.method} ${req.originalUrl} não encontrada`));
}

module.exports = { notFound };
