const LivroRepository = require('../../../domain/repositories/LivroRepository');
const Livro = require('../../../domain/entities/Livro');
const { contemTexto } = require('../../../utils/texto');

/**
 * Implementação em memória do LivroRepository. Cumpre o mesmo contrato da versão com Prisma
 * (Liskov), então os casos de uso funcionam com qualquer uma das duas. Os testes de
 * integração usam esta para não depender de banco.
 *
 * Guarda e devolve cópias, como um banco faria: alterar um objeto devolvido não altera o
 * que está salvo.
 */
class InMemoryLivroRepository extends LivroRepository {
  #livros = new Map();
  #proximoId = 1;

  async criar(livro) {
    const salvo = new Livro({ ...livro, id: this.#proximoId++ });
    this.#livros.set(salvo.id, salvo);
    return copiar(salvo);
  }

  async buscarPorId(id) {
    const livro = this.#livros.get(id);
    return livro ? copiar(livro) : null;
  }

  async buscarPorIsbn(isbn) {
    const livro = [...this.#livros.values()].find((item) => item.isbn === isbn);
    return livro ? copiar(livro) : null;
  }

  async listar({ titulo, autor, categoria } = {}) {
    return [...this.#livros.values()]
      .filter(
        (livro) =>
          contemTexto(livro.titulo, titulo) &&
          contemTexto(livro.autor, autor) &&
          contemTexto(livro.categoria, categoria),
      )
      .map(copiar);
  }

  async atualizar(livro) {
    const salvo = copiar(livro);
    this.#livros.set(salvo.id, salvo);
    return copiar(salvo);
  }

  async remover(id) {
    this.#livros.delete(id);
  }
}

function copiar(livro) {
  return new Livro({ ...livro });
}

module.exports = InMemoryLivroRepository;
