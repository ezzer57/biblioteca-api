const DomainError = require('./DomainError');

/** Dados de entrada inválidos. `detalhes` lista os campos com problema. */
class ValidationError extends DomainError {
  /**
   * @param {string} mensagem
   * @param {{ campo: string, local?: string, mensagem: string }[]} [detalhes]
   */
  constructor(mensagem, detalhes = []) {
    super(mensagem);
    this.detalhes = detalhes;
  }
}

module.exports = ValidationError;
