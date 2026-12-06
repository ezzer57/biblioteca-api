const { ConflictError, NotFoundError } = require('../../../domain/errors');

/**
 * Substitui os dados de um livro (PUT). RN07: o novo ISBN não pode ser de outro livro.
 * A regra de estoque (total não menor que os emprestados) fica na entidade Livro.
 */
class AtualizarLivro {
  /** @param {{ livroRepository: import('../../../domain/repositories/LivroRepository') }} deps */
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async executar({ id, titulo, autor, isbn, categoria, quantidadeTotal }) {
    const livro = await this.livroRepository.buscarPorId(id);
    if (!livro) {
      throw new NotFoundError(`Livro ${id} não encontrado`);
    }

    if (isbn !== livro.isbn && (await this.livroRepository.buscarPorIsbn(isbn))) {
      throw new ConflictError(`Já existe um livro com o ISBN ${isbn}`);
    }

    livro.atualizarDados({ titulo, autor, isbn, categoria, quantidadeTotal });
    return this.livroRepository.atualizar(livro);
  }
}

module.exports = AtualizarLivro;
