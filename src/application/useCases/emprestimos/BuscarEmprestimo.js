const { NotFoundError } = require('../../../domain/errors');

/** Busca um empréstimo pelo id, com o status calculado para hoje (pode estar ATRASADO). */
class BuscarEmprestimo {
  /**
   * @param {{
   *   emprestimoRepository: import('../../../domain/repositories/EmprestimoRepository'),
   *   dateProvider: { hoje: () => Date },
   * }} deps
   */
  constructor({ emprestimoRepository, dateProvider }) {
    this.emprestimoRepository = emprestimoRepository;
    this.dateProvider = dateProvider;
  }

  async executar({ id }) {
    const emprestimo = await this.emprestimoRepository.buscarPorId(id);
    if (!emprestimo) {
      throw new NotFoundError(`Empréstimo ${id} não encontrado`);
    }

    emprestimo.atualizarStatus(this.dateProvider.hoje());
    return emprestimo;
  }
}

module.exports = BuscarEmprestimo;
