/**
 * Lista empréstimos, com filtros opcionais por usuário, livro e status.
 *
 * O status ATRASADO não fica gravado: a entidade o calcula a partir de hoje. Por isso o filtro
 * de status é aplicado aqui, depois de atualizar o status de cada empréstimo, e não no banco.
 */
class ListarEmprestimos {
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

  async executar({ status, usuarioId, livroId } = {}) {
    const hoje = this.dateProvider.hoje();
    const emprestimos = await this.emprestimoRepository.listar({ usuarioId, livroId });

    for (const emprestimo of emprestimos) {
      emprestimo.atualizarStatus(hoje);
    }

    return status ? emprestimos.filter((emprestimo) => emprestimo.status === status) : emprestimos;
  }
}

module.exports = ListarEmprestimos;
