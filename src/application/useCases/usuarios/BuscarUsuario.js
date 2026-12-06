const { NotFoundError } = require('../../../domain/errors');

/** Busca um usuário pelo id. */
class BuscarUsuario {
  /** @param {{ usuarioRepository: import('../../../domain/repositories/UsuarioRepository') }} deps */
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async executar({ id }) {
    const usuario = await this.usuarioRepository.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundError(`Usuário ${id} não encontrado`);
    }
    return usuario;
  }
}

module.exports = BuscarUsuario;
