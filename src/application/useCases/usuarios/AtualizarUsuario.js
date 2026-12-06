const { NotFoundError } = require('../../../domain/errors');
const { verificarMatriculaEEmailDisponiveis } = require('./verificarUnicidade');

/** Substitui os dados de um usuário (PUT). RN07: matrícula e e-mail não podem ser de outro usuário. */
class AtualizarUsuario {
  /** @param {{ usuarioRepository: import('../../../domain/repositories/UsuarioRepository') }} deps */
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async executar({ id, nome, matricula, email, tipo }) {
    const usuario = await this.usuarioRepository.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundError(`Usuário ${id} não encontrado`);
    }

    usuario.atualizarDados({ nome, matricula, email, tipo });
    await verificarMatriculaEEmailDisponiveis(this.usuarioRepository, usuario);
    return this.usuarioRepository.atualizar(usuario);
  }
}

module.exports = AtualizarUsuario;
