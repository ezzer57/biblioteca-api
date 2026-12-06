const EmprestimoRepository = require('../../../domain/repositories/EmprestimoRepository');
const Emprestimo = require('../../../domain/entities/Emprestimo');

/**
 * Implementação em memória do EmprestimoRepository (mesmo contrato da versão com Prisma).
 * Recebe o repositório de livros para gravar o estoque junto com o empréstimo.
 */
class InMemoryEmprestimoRepository extends EmprestimoRepository {
  #emprestimos = new Map();
  #proximoId = 1;

  /** @param {{ livroRepository: import('../../../domain/repositories/LivroRepository') }} deps */
  constructor({ livroRepository }) {
    super();
    this.livroRepository = livroRepository;
  }

  async buscarPorId(id) {
    const emprestimo = this.#emprestimos.get(id);
    return emprestimo ? copiar(emprestimo) : null;
  }

  async listar({ status, usuarioId, livroId } = {}) {
    return this.#filtrar(
      (emprestimo) =>
        combina(emprestimo.status, status) &&
        combina(emprestimo.usuarioId, usuarioId) &&
        combina(emprestimo.livroId, livroId),
    );
  }

  async listarEmAbertoPorUsuario(usuarioId) {
    return this.#filtrar(
      (emprestimo) => emprestimo.usuarioId === usuarioId && emprestimo.estaEmAberto(),
    );
  }

  async existePorLivro(livroId) {
    return this.#filtrar((emprestimo) => emprestimo.livroId === livroId).length > 0;
  }

  async existePorUsuario(usuarioId) {
    return this.#filtrar((emprestimo) => emprestimo.usuarioId === usuarioId).length > 0;
  }

  async registrarEmprestimo(emprestimo, livro) {
    await this.livroRepository.atualizar(livro);
    const salvo = new Emprestimo({ ...emprestimo, id: this.#proximoId++ });
    this.#emprestimos.set(salvo.id, salvo);
    return copiar(salvo);
  }

  async registrarDevolucao(emprestimo, livro) {
    await this.livroRepository.atualizar(livro);
    const salvo = copiar(emprestimo);
    this.#emprestimos.set(salvo.id, salvo);
    return copiar(salvo);
  }

  #filtrar(condicao) {
    return [...this.#emprestimos.values()].filter(condicao).map(copiar);
  }
}

/** Filtro não informado aceita qualquer valor. */
function combina(valor, filtro) {
  return filtro === undefined || valor === filtro;
}

function copiar(emprestimo) {
  return new Emprestimo({ ...emprestimo });
}

module.exports = InMemoryEmprestimoRepository;
