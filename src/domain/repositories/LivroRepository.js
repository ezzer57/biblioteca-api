/**
 * Contrato do repositório de livros (faz o papel de uma interface).
 *
 * Os casos de uso dependem deste contrato, nunca do Prisma (Inversão de Dependência). Toda
 * implementação em src/infrastructure/repositories precisa se comportar igual (Liskov): por
 * exemplo, buscas devolvem `null` quando não encontram nada, e quem decide lançar
 * NotFoundError é o caso de uso.
 */
class LivroRepository {
  /**
   * @param {Livro} livro livro ainda sem id
   * @returns {Promise<Livro>} o livro salvo, já com id
   */
  async criar(livro) {
    throw new Error('LivroRepository.criar() não foi implementado');
  }

  /** @param {number} id @returns {Promise<Livro|null>} */
  async buscarPorId(id) {
    throw new Error('LivroRepository.buscarPorId() não foi implementado');
  }

  /** @param {string} isbn @returns {Promise<Livro|null>} */
  async buscarPorIsbn(isbn) {
    throw new Error('LivroRepository.buscarPorIsbn() não foi implementado');
  }

  /**
   * @param {{ titulo?: string, autor?: string, categoria?: string }} filtros trechos a procurar
   * @returns {Promise<Livro[]>}
   */
  async listar(filtros) {
    throw new Error('LivroRepository.listar() não foi implementado');
  }

  /** @param {Livro} livro livro com id @returns {Promise<Livro>} */
  async atualizar(livro) {
    throw new Error('LivroRepository.atualizar() não foi implementado');
  }

  /** @param {number} id @returns {Promise<void>} */
  async remover(id) {
    throw new Error('LivroRepository.remover() não foi implementado');
  }
}

module.exports = LivroRepository;
