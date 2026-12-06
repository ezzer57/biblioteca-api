// O Singleton do banco vira um falso: o teste confere só a montagem das dependências.
jest.mock('../../src/infrastructure/database/Database', () => ({
  getInstance: jest.fn(() => ({ clienteFalso: true })),
}));

const Database = require('../../src/infrastructure/database/Database');
const {
  buildContainer,
  criarRepositoriesPrisma,
  criarRepositoriesEmMemoria,
} = require('../../src/container');
const PrismaLivroRepository = require('../../src/infrastructure/repositories/prisma/PrismaLivroRepository');
const PrismaUsuarioRepository = require('../../src/infrastructure/repositories/prisma/PrismaUsuarioRepository');
const PrismaEmprestimoRepository = require('../../src/infrastructure/repositories/prisma/PrismaEmprestimoRepository');
const InMemoryLivroRepository = require('../../src/infrastructure/repositories/memoria/InMemoryLivroRepository');
const LivroController = require('../../src/interfaces/controllers/LivroController');
const UsuarioController = require('../../src/interfaces/controllers/UsuarioController');

describe('container (Composition Root)', () => {
  it('cria os repositories com Prisma sobre o cliente do Singleton Database', () => {
    const repositories = criarRepositoriesPrisma();

    expect(Database.getInstance).toHaveBeenCalledTimes(1);
    expect(repositories.livroRepository).toBeInstanceOf(PrismaLivroRepository);
    expect(repositories.usuarioRepository).toBeInstanceOf(PrismaUsuarioRepository);
    expect(repositories.emprestimoRepository).toBeInstanceOf(PrismaEmprestimoRepository);
    expect(repositories.livroRepository.prisma).toEqual({ clienteFalso: true });
  });

  it('sem opções, monta os controllers sobre os repositories com Prisma', () => {
    const container = buildContainer();

    expect(Database.getInstance).toHaveBeenCalledTimes(1);
    expect(container.livroController).toBeInstanceOf(LivroController);
    expect(container.usuarioController).toBeInstanceOf(UsuarioController);
  });

  it('aceita outros repositories, como os em memória, sem tocar no banco', () => {
    const container = buildContainer({ repositories: criarRepositoriesEmMemoria() });

    expect(Database.getInstance).not.toHaveBeenCalled();
    expect(container.livroController.criarLivro.livroRepository).toBeInstanceOf(
      InMemoryLivroRepository,
    );
  });
});
