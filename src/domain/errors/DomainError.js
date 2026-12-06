/**
 * Base dos erros de domínio. Os erros descrevem o que deu errado em termos do negócio e não
 * conhecem HTTP: quem traduz cada tipo em status code é o errorHandler (camada interfaces).
 */
class DomainError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = this.constructor.name;
  }
}

module.exports = DomainError;
