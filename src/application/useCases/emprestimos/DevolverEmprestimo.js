const { NotFoundError } = require('../../../domain/errors');

/**
 * Registra a devolução de um empréstimo. RN06: um empréstimo só pode ser devolvido uma vez.
 * O exemplar volta ao estoque (RN04), e devolução e estoque são gravados juntos.
 */
class DevolverEmprestimo {
  /**
   * @param {{
   *   emprestimoRepository: import('../../../domain/repositories/EmprestimoRepository'),
   *   livroRepository: import('../../../domain/repositories/LivroRepository'),
   *   dateProvider: { hoje: () => Date },
   * }} deps
   */
  constructor({ emprestimoRepository, livroRepository, dateProvider }) {
    this.emprestimoRepository = emprestimoRepository;
    this.livroRepository = livroRepository;
    this.dateProvider = dateProvider;
  }

  async executar({ id }) {
    const emprestimo = await this.emprestimoRepository.buscarPorId(id);
    if (!emprestimo) {
      throw new NotFoundError(`Empréstimo ${id} não encontrado`);
    }

    // RN06: se já foi devolvido, lança BusinessRuleError antes de mexer no estoque.
    emprestimo.devolver(this.dateProvider.hoje());

    // O livro existe: livro com empréstimos registrados não pode ser removido (RN08).
    const livro = await this.livroRepository.buscarPorId(emprestimo.livroId);
    livro.devolver();

    return this.emprestimoRepository.registrarDevolucao(emprestimo, livro);
  }
}

module.exports = DevolverEmprestimo;
