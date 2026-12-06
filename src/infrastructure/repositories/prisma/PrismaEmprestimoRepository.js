const EmprestimoRepository = require('../../../domain/repositories/EmprestimoRepository');
const Emprestimo = require('../../../domain/entities/Emprestimo');
const StatusEmprestimo = require('../../../domain/entities/StatusEmprestimo');

/**
 * Implementação do EmprestimoRepository com Prisma (SQLite). Empréstimo e devolução gravam o
 * empréstimo e o estoque do livro na mesma transação ($transaction).
 */
class PrismaEmprestimoRepository extends EmprestimoRepository {
  /** @param {import('@prisma/client').PrismaClient} prisma */
  constructor(prisma) {
    super();
    this.prisma = prisma;
  }

  async buscarPorId(id) {
    const registro = await this.prisma.emprestimo.findUnique({ where: { id } });
    return registro ? paraDominio(registro) : null;
  }

  async listar({ status, usuarioId, livroId } = {}) {
    const registros = await this.prisma.emprestimo.findMany({
      where: { status, usuarioId, livroId },
      orderBy: { id: 'asc' },
    });
    return registros.map(paraDominio);
  }

  async listarEmAbertoPorUsuario(usuarioId) {
    const registros = await this.prisma.emprestimo.findMany({
      where: { usuarioId, status: { not: StatusEmprestimo.DEVOLVIDO } },
      orderBy: { id: 'asc' },
    });
    return registros.map(paraDominio);
  }

  async existePorLivro(livroId) {
    return (await this.prisma.emprestimo.count({ where: { livroId } })) > 0;
  }

  async existePorUsuario(usuarioId) {
    return (await this.prisma.emprestimo.count({ where: { usuarioId } })) > 0;
  }

  async registrarEmprestimo(emprestimo, livro) {
    const [registro] = await this.prisma.$transaction([
      this.prisma.emprestimo.create({ data: paraPersistencia(emprestimo) }),
      this.prisma.livro.update({
        where: { id: livro.id },
        data: { quantidadeDisponivel: livro.quantidadeDisponivel },
      }),
    ]);
    return paraDominio(registro);
  }

  async registrarDevolucao(emprestimo, livro) {
    const [registro] = await this.prisma.$transaction([
      this.prisma.emprestimo.update({
        where: { id: emprestimo.id },
        data: { status: emprestimo.status, dataDevolucao: emprestimo.dataDevolucao },
      }),
      this.prisma.livro.update({
        where: { id: livro.id },
        data: { quantidadeDisponivel: livro.quantidadeDisponivel },
      }),
    ]);
    return paraDominio(registro);
  }
}

function paraPersistencia(emprestimo) {
  return {
    livroId: emprestimo.livroId,
    usuarioId: emprestimo.usuarioId,
    dataEmprestimo: emprestimo.dataEmprestimo,
    dataDevolucaoPrevista: emprestimo.dataDevolucaoPrevista,
    dataDevolucao: emprestimo.dataDevolucao,
    status: emprestimo.status,
  };
}

function paraDominio(registro) {
  return new Emprestimo(registro);
}

module.exports = PrismaEmprestimoRepository;
