const Livro = require('../../../domain/entities/Livro');
const { ConflictError } = require('../../../domain/errors');

/** Cadastra um livro. RN07: o ISBN não pode se repetir. */
class CriarLivro {
  /** @param {{ livroRepository: import('../../../domain/repositories/LivroRepository') }} deps */
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async executar({ titulo, autor, isbn, categoria, quantidadeTotal }) {
    const livro = new Livro({ titulo, autor, isbn, categoria, quantidadeTotal });

    if (await this.livroRepository.buscarPorIsbn(isbn)) {
      throw new ConflictError(`Já existe um livro com o ISBN ${isbn}`);
    }

    return this.livroRepository.criar(livro);
  }
}

module.exports = CriarLivro;
