const Database = require('./infrastructure/database/Database');
const PrismaLivroRepository = require('./infrastructure/repositories/prisma/PrismaLivroRepository');
const PrismaUsuarioRepository = require('./infrastructure/repositories/prisma/PrismaUsuarioRepository');
const PrismaEmprestimoRepository = require('./infrastructure/repositories/prisma/PrismaEmprestimoRepository');
const InMemoryLivroRepository = require('./infrastructure/repositories/memoria/InMemoryLivroRepository');
const InMemoryUsuarioRepository = require('./infrastructure/repositories/memoria/InMemoryUsuarioRepository');
const InMemoryEmprestimoRepository = require('./infrastructure/repositories/memoria/InMemoryEmprestimoRepository');
const CriarLivro = require('./application/useCases/livros/CriarLivro');
const ListarLivros = require('./application/useCases/livros/ListarLivros');
const BuscarLivro = require('./application/useCases/livros/BuscarLivro');
const AtualizarLivro = require('./application/useCases/livros/AtualizarLivro');
const RemoverLivro = require('./application/useCases/livros/RemoverLivro');
const CriarUsuario = require('./application/useCases/usuarios/CriarUsuario');
const ListarUsuarios = require('./application/useCases/usuarios/ListarUsuarios');
const BuscarUsuario = require('./application/useCases/usuarios/BuscarUsuario');
const AtualizarUsuario = require('./application/useCases/usuarios/AtualizarUsuario');
const RemoverUsuario = require('./application/useCases/usuarios/RemoverUsuario');
const RealizarEmprestimo = require('./application/useCases/emprestimos/RealizarEmprestimo');
const DevolverEmprestimo = require('./application/useCases/emprestimos/DevolverEmprestimo');
const ListarEmprestimos = require('./application/useCases/emprestimos/ListarEmprestimos');
const BuscarEmprestimo = require('./application/useCases/emprestimos/BuscarEmprestimo');
const TipoUsuario = require('./domain/entities/TipoUsuario');
const CriadorEmprestimoAluno = require('./domain/factories/CriadorEmprestimoAluno');
const CriadorEmprestimoProfessor = require('./domain/factories/CriadorEmprestimoProfessor');
const LivroController = require('./interfaces/controllers/LivroController');
const UsuarioController = require('./interfaces/controllers/UsuarioController');
const EmprestimoController = require('./interfaces/controllers/EmprestimoController');

/*
 * Composition Root: o único lugar do projeto que conhece as implementações concretas.
 *
 * Cada dependência é criada aqui e entregue pelo construtor de quem precisa dela
 * (repository -> caso de uso -> controller). As demais camadas recebem abstrações e nunca
 * instanciam infraestrutura, o que aplica a Inversão de Dependência (DIP). Trocar o banco
 * pela memória, como fazem os testes de integração, muda só a linha que escolhe os repositories.
 */

/** Repositories com Prisma (SQLite), usados pela API de verdade. */
function criarRepositoriesPrisma() {
  const prisma = Database.getInstance();
  return {
    livroRepository: new PrismaLivroRepository(prisma),
    usuarioRepository: new PrismaUsuarioRepository(prisma),
    emprestimoRepository: new PrismaEmprestimoRepository(prisma),
  };
}

/** Repositories em memória: cada chamada começa vazia. Usados nos testes de integração. */
function criarRepositoriesEmMemoria() {
  const livroRepository = new InMemoryLivroRepository();
  return {
    livroRepository,
    usuarioRepository: new InMemoryUsuarioRepository(),
    emprestimoRepository: new InMemoryEmprestimoRepository({ livroRepository }),
  };
}

/** Relógio de verdade. Os testes passam um relógio falso para decidir que dia é "hoje". */
const relogioDoSistema = { hoje: () => new Date() };

/**
 * Um criador de empréstimo (Factory Method) por tipo de usuário. Cada criador escolhe a
 * política de prazo (Strategy) do seu tipo (RN02).
 */
function criarCriadoresDeEmprestimo() {
  return {
    [TipoUsuario.ALUNO]: new CriadorEmprestimoAluno(),
    [TipoUsuario.PROFESSOR]: new CriadorEmprestimoProfessor(),
  };
}

/**
 * Monta casos de uso e controllers sobre os repositories recebidos.
 *
 * @param {{
 *   repositories?: ReturnType<typeof criarRepositoriesPrisma>,
 *   dateProvider?: { hoje: () => Date },
 * }} [opcoes] por padrão, os repositories com Prisma e o relógio do sistema
 * @returns {{
 *   livroController: LivroController,
 *   usuarioController: UsuarioController,
 *   emprestimoController: EmprestimoController,
 * }}
 */
function buildContainer({
  repositories = criarRepositoriesPrisma(),
  dateProvider = relogioDoSistema,
} = {}) {
  const { livroRepository, usuarioRepository, emprestimoRepository } = repositories;

  const livroController = new LivroController({
    criarLivro: new CriarLivro({ livroRepository }),
    listarLivros: new ListarLivros({ livroRepository }),
    buscarLivro: new BuscarLivro({ livroRepository }),
    atualizarLivro: new AtualizarLivro({ livroRepository }),
    removerLivro: new RemoverLivro({ livroRepository, emprestimoRepository }),
  });

  const usuarioController = new UsuarioController({
    criarUsuario: new CriarUsuario({ usuarioRepository }),
    listarUsuarios: new ListarUsuarios({ usuarioRepository }),
    buscarUsuario: new BuscarUsuario({ usuarioRepository }),
    atualizarUsuario: new AtualizarUsuario({ usuarioRepository }),
    removerUsuario: new RemoverUsuario({ usuarioRepository, emprestimoRepository }),
  });

  const emprestimoController = new EmprestimoController({
    realizarEmprestimo: new RealizarEmprestimo({
      usuarioRepository,
      livroRepository,
      emprestimoRepository,
      criadores: criarCriadoresDeEmprestimo(),
      dateProvider,
    }),
    devolverEmprestimo: new DevolverEmprestimo({
      emprestimoRepository,
      livroRepository,
      dateProvider,
    }),
    listarEmprestimos: new ListarEmprestimos({ emprestimoRepository, dateProvider }),
    buscarEmprestimo: new BuscarEmprestimo({ emprestimoRepository, dateProvider }),
  });

  return { livroController, usuarioController, emprestimoController };
}

module.exports = { buildContainer, criarRepositoriesPrisma, criarRepositoriesEmMemoria };
