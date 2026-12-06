const DomainError = require('./DomainError');

/** Uma regra de negócio impede a operação (ex.: livro sem exemplar disponível, RN05). */
class BusinessRuleError extends DomainError {}

module.exports = BusinessRuleError;
