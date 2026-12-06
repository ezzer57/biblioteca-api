const UsuarioRepository = require('../../../domain/repositories/UsuarioRepository');
const Usuario = require('../../../domain/entities/Usuario');
const { contemTexto } = require('../../../utils/texto');

/** Implementação em memória do UsuarioRepository (mesmo contrato da versão com Prisma). */
class InMemoryUsuarioRepository extends UsuarioRepository {
  #usuarios = new Map();
  #proximoId = 1;

  async criar(usuario) {
    const salvo = new Usuario({ ...usuario, id: this.#proximoId++ });
    this.#usuarios.set(salvo.id, salvo);
    return copiar(salvo);
  }

  async buscarPorId(id) {
    const usuario = this.#usuarios.get(id);
    return usuario ? copiar(usuario) : null;
  }

  async buscarPorMatricula(matricula) {
    return this.#buscarPor((usuario) => usuario.matricula === matricula);
  }

  async buscarPorEmail(email) {
    return this.#buscarPor((usuario) => usuario.email === email);
  }

  async listar({ nome, tipo } = {}) {
    return [...this.#usuarios.values()]
      .filter((usuario) => contemTexto(usuario.nome, nome) && (!tipo || usuario.tipo === tipo))
      .map(copiar);
  }

  async atualizar(usuario) {
    const salvo = copiar(usuario);
    this.#usuarios.set(salvo.id, salvo);
    return copiar(salvo);
  }

  async remover(id) {
    this.#usuarios.delete(id);
  }

  #buscarPor(condicao) {
    const usuario = [...this.#usuarios.values()].find(condicao);
    return usuario ? copiar(usuario) : null;
  }
}

function copiar(usuario) {
  return new Usuario({ ...usuario });
}

module.exports = InMemoryUsuarioRepository;
