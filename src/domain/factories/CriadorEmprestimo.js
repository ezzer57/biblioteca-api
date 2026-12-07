const Emprestimo = require('../entities/Emprestimo');
const StatusEmprestimo = require('../entities/StatusEmprestimo');

/**
 * Factory Method (GoF): cria empréstimos válidos.
 *
 * `criar()` é igual para todos os tipos de usuário: monta o empréstimo e calcula a devolução
 * prevista. O que muda de um tipo para outro é a política de prazo (uma Strategy), e quem a
 * escolhe é o factory method `criarPoliticaDePrazo()`, que cada subclasse sobrescreve. Assim,
 * `criar()` não conhece nenhuma política concreta.
 */
class CriadorEmprestimo {
  /**
   * @param {{
   *   usuario: import('../entities/Usuario'),
   *   livro: import('../entities/Livro'),
   *   dataEmprestimo: Date,
   * }} dados
   * @returns {Emprestimo} empréstimo ATIVO, ainda sem id
   */
  criar({ usuario, livro, dataEmprestimo }) {
    const politicaDePrazo = this.criarPoliticaDePrazo();

    return new Emprestimo({
      usuarioId: usuario.id,
      livroId: livro.id,
      dataEmprestimo,
      dataDevolucaoPrevista: politicaDePrazo.calcularDataPrevista(dataEmprestimo),
      status: StatusEmprestimo.ATIVO,
    });
  }

  /**
   * Factory method: cada subclasse devolve a política de prazo do seu tipo de usuário.
   *
   * @returns {import('../strategies/PrazoDevolucaoStrategy')}
   */
  criarPoliticaDePrazo() {
    throw new Error('CriadorEmprestimo.criarPoliticaDePrazo() não foi implementado');
  }
}

module.exports = CriadorEmprestimo;
