const { ConflictError, NotFoundError } = require('../../../domain/errors');

/** Remove um usuário. RN08: usuário com empréstimos registrados não pode ser removido. */
class RemoverUsuario {
  /**
   * @param {{
   *   usuarioRepository: import('../../../domain/repositories/UsuarioRepository'),
   *   emprestimoRepository: import('../../../domain/repositories/EmprestimoRepository'),
   * }} deps
   */
  constructor({ usuarioRepository, emprestimoRepository }) {
    this.usuarioRepository = usuarioRepository;
    this.emprestimoRepository = emprestimoRepository;
  }

  async executar({ id }) {
    const usuario = await this.usuarioRepository.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundError(`Usuário ${id} não encontrado`);
    }

    if (await this.emprestimoRepository.existePorUsuario(id)) {
      throw new ConflictError(
        `O usuário ${id} tem empréstimos registrados e não pode ser removido`,
      );
    }

    await this.usuarioRepository.remover(id);
  }
}

module.exports = RemoverUsuario;
