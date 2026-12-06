const Usuario = require('../../../domain/entities/Usuario');
const { verificarMatriculaEEmailDisponiveis } = require('./verificarUnicidade');

/** Cadastra um usuário. RN07: matrícula e e-mail não podem se repetir. */
class CriarUsuario {
  /** @param {{ usuarioRepository: import('../../../domain/repositories/UsuarioRepository') }} deps */
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async executar({ nome, matricula, email, tipo }) {
    const usuario = new Usuario({ nome, matricula, email, tipo });
    await verificarMatriculaEEmailDisponiveis(this.usuarioRepository, usuario);
    return this.usuarioRepository.criar(usuario);
  }
}

module.exports = CriarUsuario;
