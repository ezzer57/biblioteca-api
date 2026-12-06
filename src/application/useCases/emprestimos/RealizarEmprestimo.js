const { BusinessRuleError, NotFoundError } = require('../../../domain/errors');

/** RN01: máximo de empréstimos em aberto por usuário. */
const LIMITE_DE_EMPRESTIMOS_EM_ABERTO = 3;

/**
 * Empresta um exemplar de um livro a um usuário.
 *
 * Ordem das verificações, da qual os testes dependem: o usuário existe, o livro existe, o
 * usuário não tem empréstimo atrasado (RN03), tem menos de 3 empréstimos em aberto (RN01) e o
 * livro tem exemplar disponível (RN05). O prazo vem do criador do tipo do usuário (RN02), e o
 * empréstimo é gravado junto com o estoque do livro (RN04).
 */
class RealizarEmprestimo {
  /**
   * @param {{
   *   usuarioRepository: import('../../../domain/repositories/UsuarioRepository'),
   *   livroRepository: import('../../../domain/repositories/LivroRepository'),
   *   emprestimoRepository: import('../../../domain/repositories/EmprestimoRepository'),
   *   criadores: Record<string, import('../../../domain/factories/CriadorEmprestimo')>,
   *   dateProvider: { hoje: () => Date },
   * }} deps `criadores` tem um criador por tipo de usuário: `{ ALUNO: ..., PROFESSOR: ... }`
   */
  constructor({
    usuarioRepository,
    livroRepository,
    emprestimoRepository,
    criadores,
    dateProvider,
  }) {
    this.usuarioRepository = usuarioRepository;
    this.livroRepository = livroRepository;
    this.emprestimoRepository = emprestimoRepository;
    this.criadores = criadores;
    this.dateProvider = dateProvider;
  }

  async executar({ usuarioId, livroId }) {
    const usuario = await this.usuarioRepository.buscarPorId(usuarioId);
    if (!usuario) {
      throw new NotFoundError(`Usuário ${usuarioId} não encontrado`);
    }

    const livro = await this.livroRepository.buscarPorId(livroId);
    if (!livro) {
      throw new NotFoundError(`Livro ${livroId} não encontrado`);
    }

    // Um único "agora" para a operação inteira: vale para a RN03 e para a data do empréstimo.
    const hoje = this.dateProvider.hoje();
    await this.#verificarSeUsuarioPodeEmprestar(usuario, hoje);

    // RN05: sem exemplar disponível, lança BusinessRuleError. RN04: tira um exemplar do estoque.
    livro.emprestar();

    const emprestimo = this.#criadorPara(usuario).criar({ usuario, livro, dataEmprestimo: hoje });
    return this.emprestimoRepository.registrarEmprestimo(emprestimo, livro);
  }

  /** RN03 e RN01, nesta ordem, sobre os empréstimos do usuário que ainda estão em aberto. */
  async #verificarSeUsuarioPodeEmprestar(usuario, hoje) {
    const emAberto = await this.emprestimoRepository.listarEmAbertoPorUsuario(usuario.id);

    if (emAberto.some((emprestimo) => emprestimo.estaAtrasado(hoje))) {
      throw new BusinessRuleError('Usuário possui empréstimo atrasado');
    }
    if (emAberto.length >= LIMITE_DE_EMPRESTIMOS_EM_ABERTO) {
      throw new BusinessRuleError(
        `O usuário já tem ${LIMITE_DE_EMPRESTIMOS_EM_ABERTO} empréstimos em aberto, o máximo permitido`,
      );
    }
  }

  /** RN02: o criador do tipo do usuário define o prazo de devolução. */
  #criadorPara(usuario) {
    const criador = this.criadores[usuario.tipo];
    if (!criador) {
      throw new Error(`Nenhum criador de empréstimo configurado para o tipo ${usuario.tipo}`);
    }
    return criador;
  }
}

module.exports = RealizarEmprestimo;
