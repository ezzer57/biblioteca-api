const DomainError = require('./DomainError');

/** O recurso procurado não existe. */
class NotFoundError extends DomainError {}

module.exports = NotFoundError;
