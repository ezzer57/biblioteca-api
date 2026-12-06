const DomainError = require('./DomainError');

/** A operação conflita com o estado atual dos dados (ex.: ISBN repetido, RN07; remoção bloqueada, RN08). */
class ConflictError extends DomainError {}

module.exports = ConflictError;
