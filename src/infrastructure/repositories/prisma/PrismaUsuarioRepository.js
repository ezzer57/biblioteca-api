const UsuarioRepository = require('../../../domain/repositories/UsuarioRepository');
const Usuario = require('../../../domain/entities/Usuario');

/** Implementação do UsuarioRepository com Prisma (SQLite). Converte registros em entidades. */
class PrismaUsuarioRepository extends UsuarioRepository {
  /** @param {import('@prisma/client').PrismaClient} prisma */
  constructor(prisma) {
    super();
    this.prisma = prisma;
  }

  async criar(usuario) {
    const registro = await this.prisma.usuario.create({ data: paraPersistencia(usuario) });
    return paraDominio(registro);
  }

  async buscarPorId(id) {
    const registro = await this.prisma.usuario.findUnique({ where: { id } });
    return registro ? paraDominio(registro) : null;
  }

  async buscarPorMatricula(matricula) {
    const registro = await this.prisma.usuario.findUnique({ where: { matricula } });
    return registro ? paraDominio(registro) : null;
  }

  async buscarPorEmail(email) {
    const registro = await this.prisma.usuario.findUnique({ where: { email } });
    return registro ? paraDominio(registro) : null;
  }

  async listar({ nome, tipo } = {}) {
    const registros = await this.prisma.usuario.findMany({
      where: {
        nome: nome ? { contains: nome } : undefined,
        tipo,
      },
      orderBy: { id: 'asc' },
    });
    return registros.map(paraDominio);
  }

  async atualizar(usuario) {
    const registro = await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: paraPersistencia(usuario),
    });
    return paraDominio(registro);
  }

  async remover(id) {
    await this.prisma.usuario.delete({ where: { id } });
  }
}

function paraPersistencia(usuario) {
  return {
    nome: usuario.nome,
    matricula: usuario.matricula,
    email: usuario.email,
    tipo: usuario.tipo,
  };
}

function paraDominio(registro) {
  return new Usuario(registro);
}

module.exports = PrismaUsuarioRepository;
