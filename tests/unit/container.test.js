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
const TipoUsuario = require('../../src/domain/entities/TipoUsuario');
const CriadorEmprestimoAluno = require('../../src/domain/factories/CriadorEmprestimoAluno');
const CriadorEmprestimoProfessor = require('../../src/domain/factories/CriadorEmprestimoProfessor');
const LivroController = require('../../src/interfaces/controllers/LivroController');
const UsuarioController = require('../../src/interfaces/controllers/UsuarioController');
const EmprestimoController = require('../../src/interfaces/controllers/EmprestimoController');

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
    expect(container.emprestimoController).toBeInstanceOf(EmprestimoController);
  });

  it('aceita outros repositories, como os em memória, sem tocar no banco', () => {
    const container = buildContainer({ repositories: criarRepositoriesEmMemoria() });

    expect(Database.getInstance).not.toHaveBeenCalled();
    expect(container.livroController.criarLivro.livroRepository).toBeInstanceOf(
      InMemoryLivroRepository,
    );
  });

  describe('empréstimos', () => {
    const montarEmprestimos = (opcoes = {}) =>
      buildContainer({ repositories: criarRepositoriesEmMemoria(), ...opcoes })
        .emprestimoController;

    it('tem um criador de empréstimo para cada tipo de usuário (RN02)', () => {
      const { criadores } = montarEmprestimos().realizarEmprestimo;

      expect(Object.keys(criadores).sort()).toEqual(Object.values(TipoUsuario).sort());
      expect(criadores[TipoUsuario.ALUNO]).toBeInstanceOf(CriadorEmprestimoAluno);
      expect(criadores[TipoUsuario.PROFESSOR]).toBeInstanceOf(CriadorEmprestimoProfessor);
    });

    it('entrega o mesmo relógio a todos os casos de uso de empréstimo', () => {
      const relogio = { hoje: () => new Date('2026-12-10T10:00:00Z') };

      const controller = montarEmprestimos({ dateProvider: relogio });

      expect(controller.realizarEmprestimo.dateProvider).toBe(relogio);
      expect(controller.devolverEmprestimo.dateProvider).toBe(relogio);
      expect(controller.listarEmprestimos.dateProvider).toBe(relogio);
      expect(controller.buscarEmprestimo.dateProvider).toBe(relogio);
    });

    it('sem relógio informado, usa a data do sistema', () => {
      const antes = Date.now();

      const hoje = montarEmprestimos().realizarEmprestimo.dateProvider.hoje();

      expect(hoje).toBeInstanceOf(Date);
      expect(hoje.getTime()).toBeGreaterThanOrEqual(antes);
      expect(hoje.getTime()).toBeLessThanOrEqual(Date.now());
    });
  });
});
