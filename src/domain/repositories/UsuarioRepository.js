/**
 * Contrato do repositório de usuários (faz o papel de uma interface).
 * Mesmas regras do LivroRepository: buscas devolvem `null` quando não encontram nada.
 */
class UsuarioRepository {
  /** @param {Usuario} usuario usuário ainda sem id @returns {Promise<Usuario>} já com id */
  async criar(usuario) {
    throw new Error('UsuarioRepository.criar() não foi implementado');
  }

  /** @param {number} id @returns {Promise<Usuario|null>} */
  async buscarPorId(id) {
    throw new Error('UsuarioRepository.buscarPorId() não foi implementado');
  }

  /** @param {string} matricula @returns {Promise<Usuario|null>} */
  async buscarPorMatricula(matricula) {
    throw new Error('UsuarioRepository.buscarPorMatricula() não foi implementado');
  }

  /** @param {string} email @returns {Promise<Usuario|null>} */
  async buscarPorEmail(email) {
    throw new Error('UsuarioRepository.buscarPorEmail() não foi implementado');
  }

  /**
   * @param {{ nome?: string, tipo?: string }} filtros trecho do nome e tipo exato
   * @returns {Promise<Usuario[]>}
   */
  async listar(filtros) {
    throw new Error('UsuarioRepository.listar() não foi implementado');
  }

  /** @param {Usuario} usuario usuário com id @returns {Promise<Usuario>} */
  async atualizar(usuario) {
    throw new Error('UsuarioRepository.atualizar() não foi implementado');
  }

  /** @param {number} id @returns {Promise<void>} */
  async remover(id) {
    throw new Error('UsuarioRepository.remover() não foi implementado');
  }
}

module.exports = UsuarioRepository;
