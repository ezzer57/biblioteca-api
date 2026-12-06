const LivroRepository = require('../../../domain/repositories/LivroRepository');
const Livro = require('../../../domain/entities/Livro');

/** Implementação do LivroRepository com Prisma (SQLite). Converte registros em entidades. */
class PrismaLivroRepository extends LivroRepository {
  /** @param {import('@prisma/client').PrismaClient} prisma */
  constructor(prisma) {
    super();
    this.prisma = prisma;
  }

  async criar(livro) {
    const registro = await this.prisma.livro.create({ data: paraPersistencia(livro) });
    return paraDominio(registro);
  }

  async buscarPorId(id) {
    const registro = await this.prisma.livro.findUnique({ where: { id } });
    return registro ? paraDominio(registro) : null;
  }

  async buscarPorIsbn(isbn) {
    const registro = await this.prisma.livro.findUnique({ where: { isbn } });
    return registro ? paraDominio(registro) : null;
  }

  async listar({ titulo, autor, categoria } = {}) {
    const registros = await this.prisma.livro.findMany({
      where: {
        titulo: titulo ? { contains: titulo } : undefined,
        autor: autor ? { contains: autor } : undefined,
        categoria: categoria ? { contains: categoria } : undefined,
      },
      orderBy: { id: 'asc' },
    });
    return registros.map(paraDominio);
  }

  async atualizar(livro) {
    const registro = await this.prisma.livro.update({
      where: { id: livro.id },
      data: paraPersistencia(livro),
    });
    return paraDominio(registro);
  }

  async remover(id) {
    await this.prisma.livro.delete({ where: { id } });
  }
}

function paraPersistencia(livro) {
  return {
    titulo: livro.titulo,
    autor: livro.autor,
    isbn: livro.isbn,
    categoria: livro.categoria,
    quantidadeTotal: livro.quantidadeTotal,
    quantidadeDisponivel: livro.quantidadeDisponivel,
  };
}

function paraDominio(registro) {
  return new Livro(registro);
}

module.exports = PrismaLivroRepository;
