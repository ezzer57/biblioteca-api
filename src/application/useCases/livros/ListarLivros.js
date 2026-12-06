/** Lista os livros, com filtros opcionais por trecho do título, do autor ou da categoria. */
class ListarLivros {
  /** @param {{ livroRepository: import('../../../domain/repositories/LivroRepository') }} deps */
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async executar({ titulo, autor, categoria } = {}) {
    return this.livroRepository.listar({ titulo, autor, categoria });
  }
}

module.exports = ListarLivros;
