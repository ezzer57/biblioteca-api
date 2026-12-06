const { ConflictError } = require('../../../domain/errors');

/**
 * RN07: matrícula e e-mail não podem pertencer a outro usuário.
 * Usada ao criar (usuário ainda sem id) e ao atualizar (aí o próprio usuário não conta).
 *
 * @param {import('../../../domain/repositories/UsuarioRepository')} usuarioRepository
 * @param {import('../../../domain/entities/Usuario')} usuario
 */
async function verificarMatriculaEEmailDisponiveis(usuarioRepository, { id, matricula, email }) {
  const mesmaMatricula = await usuarioRepository.buscarPorMatricula(matricula);
  if (mesmaMatricula && mesmaMatricula.id !== id) {
    throw new ConflictError(`Já existe um usuário com a matrícula ${matricula}`);
  }

  const mesmoEmail = await usuarioRepository.buscarPorEmail(email);
  if (mesmoEmail && mesmoEmail.id !== id) {
    throw new ConflictError(`Já existe um usuário com o e-mail ${email}`);
  }
}

module.exports = { verificarMatriculaEEmailDisponiveis };
