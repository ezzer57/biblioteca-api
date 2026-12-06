const { NotFoundError } = require('../../../domain/errors');

/** Busca um livro pelo id. */
class BuscarLivro {
  /** @param {{ livroRepository: import('../../../domain/repositories/LivroRepository') }} deps */
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async executar({ id }) {
    const livro = await this.livroRepository.buscarPorId(id);
    if (!livro) {
      throw new NotFoundError(`Livro ${id} não encontrado`);
    }
    return livro;
  }
}

module.exports = BuscarLivro;
