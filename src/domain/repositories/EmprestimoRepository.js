/**
 * Contrato do repositório de empréstimos (faz o papel de uma interface).
 *
 * Emprestar e devolver mudam duas coisas ao mesmo tempo, o empréstimo e o estoque do livro.
 * Por isso `registrarEmprestimo` e `registrarDevolucao` gravam as duas numa única operação
 * atômica: ou tudo é salvo, ou nada é.
 */
class EmprestimoRepository {
  /** @param {number} id @returns {Promise<Emprestimo|null>} */
  async buscarPorId(id) {
    throw new Error('EmprestimoRepository.buscarPorId() não foi implementado');
  }

  /**
   * Não há filtro por status: ATRASADO é calculado pela entidade a partir da data de hoje, então
   * só o caso de uso sabe o status real de cada empréstimo.
   * @param {{ usuarioId?: number, livroId?: number }} filtros
   * @returns {Promise<Emprestimo[]>}
   */
  async listar(filtros) {
    throw new Error('EmprestimoRepository.listar() não foi implementado');
  }

  /** Empréstimos ainda não devolvidos do usuário. @param {number} usuarioId @returns {Promise<Emprestimo[]>} */
  async listarEmAbertoPorUsuario(usuarioId) {
    throw new Error('EmprestimoRepository.listarEmAbertoPorUsuario() não foi implementado');
  }

  /** @param {number} livroId @returns {Promise<boolean>} */
  async existePorLivro(livroId) {
    throw new Error('EmprestimoRepository.existePorLivro() não foi implementado');
  }

  /** @param {number} usuarioId @returns {Promise<boolean>} */
  async existePorUsuario(usuarioId) {
    throw new Error('EmprestimoRepository.existePorUsuario() não foi implementado');
  }

  /**
   * Salva o novo empréstimo e o estoque atualizado do livro, juntos.
   * @param {Emprestimo} emprestimo empréstimo ainda sem id
   * @param {Livro} livro livro com a quantidade disponível já reduzida
   * @returns {Promise<Emprestimo>} o empréstimo salvo, já com id
   */
  async registrarEmprestimo(emprestimo, livro) {
    throw new Error('EmprestimoRepository.registrarEmprestimo() não foi implementado');
  }

  /**
   * Salva a devolução e o estoque atualizado do livro, juntos.
   * @param {Emprestimo} emprestimo empréstimo já marcado como devolvido
   * @param {Livro} livro livro com a quantidade disponível já aumentada
   * @returns {Promise<Emprestimo>}
   */
  async registrarDevolucao(emprestimo, livro) {
    throw new Error('EmprestimoRepository.registrarDevolucao() não foi implementado');
  }
}

module.exports = EmprestimoRepository;
