/** Lista os usuários, com filtros opcionais por trecho do nome e por tipo. */
class ListarUsuarios {
  /** @param {{ usuarioRepository: import('../../../domain/repositories/UsuarioRepository') }} deps */
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async executar({ nome, tipo } = {}) {
    return this.usuarioRepository.listar({ nome, tipo });
  }
}

module.exports = ListarUsuarios;
