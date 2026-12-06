const { ConflictError, NotFoundError } = require('../../../domain/errors');

/** Remove um livro. RN08: livro com empréstimos registrados não pode ser removido. */
class RemoverLivro {
  /**
   * @param {{
   *   livroRepository: import('../../../domain/repositories/LivroRepository'),
   *   emprestimoRepository: import('../../../domain/repositories/EmprestimoRepository'),
   * }} deps
   */
  constructor({ livroRepository, emprestimoRepository }) {
    this.livroRepository = livroRepository;
    this.emprestimoRepository = emprestimoRepository;
  }

  async executar({ id }) {
    const livro = await this.livroRepository.buscarPorId(id);
    if (!livro) {
      throw new NotFoundError(`Livro ${id} não encontrado`);
    }

    if (await this.emprestimoRepository.existePorLivro(id)) {
      throw new ConflictError(`O livro ${id} tem empréstimos registrados e não pode ser removido`);
    }

    await this.livroRepository.remover(id);
  }
}

module.exports = RemoverLivro;
