const RealizarEmprestimo = require('../../../../src/application/useCases/emprestimos/RealizarEmprestimo');
const CriadorEmprestimoAluno = require('../../../../src/domain/factories/CriadorEmprestimoAluno');
const CriadorEmprestimoProfessor = require('../../../../src/domain/factories/CriadorEmprestimoProfessor');
const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const Livro = require('../../../../src/domain/entities/Livro');
const Usuario = require('../../../../src/domain/entities/Usuario');
const { BusinessRuleError, NotFoundError } = require('../../../../src/domain/errors');
const { dadosDeLivro, dadosDeUsuario } = require('../../../helpers/dados');

// O relógio é uma dependência (dateProvider): os testes fixam "hoje" e não dependem da data
// em que rodam.
const HOJE = new Date('2026-12-10T10:00:00Z');
const UM_DIA = 24 * 60 * 60 * 1000;

/** Empréstimo em aberto do usuário 1 que vence daqui a `dias` dias (negativo: já venceu). */
function emprestimoQueVenceEm(dias, id = 1) {
  const prevista = new Date(HOJE.getTime() + dias * UM_DIA);
  return new Emprestimo({
    id,
    livroId: 2,
    usuarioId: 1,
    dataEmprestimo: new Date(prevista.getTime() - 7 * UM_DIA),
    dataDevolucaoPrevista: prevista,
  });
}

describe('RealizarEmprestimo', () => {
  let dependencias;
  let realizarEmprestimo;

  beforeEach(() => {
    dependencias = {
      usuarioRepository: {
        buscarPorId: jest.fn().mockResolvedValue(new Usuario(dadosDeUsuario({ id: 1 }))),
      },
      livroRepository: {
        buscarPorId: jest
          .fn()
          .mockResolvedValue(new Livro(dadosDeLivro({ id: 1, quantidadeTotal: 2 }))),
      },
      emprestimoRepository: {
        listarEmAbertoPorUsuario: jest.fn().mockResolvedValue([]),
        registrarEmprestimo: jest.fn(
          async (emprestimo) => new Emprestimo({ ...emprestimo, id: 10 }),
        ),
      },
      criadores: {
        ALUNO: new CriadorEmprestimoAluno(),
        PROFESSOR: new CriadorEmprestimoProfessor(),
      },
      dateProvider: { hoje: () => HOJE },
    };
    realizarEmprestimo = new RealizarEmprestimo(dependencias);
  });

  it('empresta ao aluno com 7 dias de prazo e grava o empréstimo junto com o estoque', async () => {
    const emprestimo = await realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 });

    expect(emprestimo).toMatchObject({
      id: 10,
      usuarioId: 1,
      livroId: 1,
      dataEmprestimo: HOJE,
      dataDevolucaoPrevista: new Date('2026-12-17T10:00:00Z'),
      status: 'ATIVO',
    });
    const [, livroGravado] = dependencias.emprestimoRepository.registrarEmprestimo.mock.calls[0];
    expect(livroGravado.quantidadeDisponivel).toBe(1); // RN04: um exemplar a menos
  });

  it('dá 14 dias de prazo ao professor (RN02)', async () => {
    dependencias.usuarioRepository.buscarPorId.mockResolvedValue(
      new Usuario(dadosDeUsuario({ id: 1, tipo: 'PROFESSOR' })),
    );

    const emprestimo = await realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 });

    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-12-24T10:00:00Z'));
  });

  it('lança NotFoundError quando o usuário não existe', async () => {
    dependencias.usuarioRepository.buscarPorId.mockResolvedValue(null);

    const resultado = realizarEmprestimo.executar({ usuarioId: 9, livroId: 1 });

    await expect(resultado).rejects.toThrow(NotFoundError);
    await expect(resultado).rejects.toThrow('Usuário 9 não encontrado');
  });

  it('lança NotFoundError quando o livro não existe', async () => {
    dependencias.livroRepository.buscarPorId.mockResolvedValue(null);

    const resultado = realizarEmprestimo.executar({ usuarioId: 1, livroId: 9 });

    await expect(resultado).rejects.toThrow(NotFoundError);
    await expect(resultado).rejects.toThrow('Livro 9 não encontrado');
  });

  it('empresta a quem tem até 2 empréstimos em aberto no prazo', async () => {
    dependencias.emprestimoRepository.listarEmAbertoPorUsuario.mockResolvedValue([
      emprestimoQueVenceEm(3, 1),
      emprestimoQueVenceEm(5, 2),
    ]);

    await expect(realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 })).resolves.toMatchObject({
      id: 10,
    });
  });

  it('não empresta a quem já tem 3 empréstimos em aberto (RN01)', async () => {
    dependencias.emprestimoRepository.listarEmAbertoPorUsuario.mockResolvedValue([
      emprestimoQueVenceEm(1, 1),
      emprestimoQueVenceEm(3, 2),
      emprestimoQueVenceEm(5, 3),
    ]);

    const resultado = realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 });

    await expect(resultado).rejects.toThrow(BusinessRuleError);
    await expect(resultado).rejects.toThrow(
      'O usuário já tem 3 empréstimos em aberto, o máximo permitido',
    );
    expect(dependencias.emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('não empresta livro sem exemplar disponível (RN05)', async () => {
    dependencias.livroRepository.buscarPorId.mockResolvedValue(
      new Livro(dadosDeLivro({ id: 1, quantidadeTotal: 1, quantidadeDisponivel: 0 })),
    );

    const resultado = realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 });

    await expect(resultado).rejects.toThrow(BusinessRuleError);
    await expect(resultado).rejects.toThrow('não tem exemplares disponíveis');
    expect(dependencias.emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('confere o limite de empréstimos (RN01) antes do estoque (RN05)', async () => {
    dependencias.emprestimoRepository.listarEmAbertoPorUsuario.mockResolvedValue([
      emprestimoQueVenceEm(1, 1),
      emprestimoQueVenceEm(3, 2),
      emprestimoQueVenceEm(5, 3),
    ]);
    dependencias.livroRepository.buscarPorId.mockResolvedValue(
      new Livro(dadosDeLivro({ id: 1, quantidadeTotal: 1, quantidadeDisponivel: 0 })),
    );

    await expect(realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 })).rejects.toThrow(
      'O usuário já tem 3 empréstimos em aberto',
    );
  });

  it('falha quando não há criador configurado para o tipo do usuário', async () => {
    realizarEmprestimo = new RealizarEmprestimo({
      ...dependencias,
      criadores: { ALUNO: new CriadorEmprestimoAluno() },
    });
    dependencias.usuarioRepository.buscarPorId.mockResolvedValue(
      new Usuario(dadosDeUsuario({ id: 1, tipo: 'PROFESSOR' })),
    );

    await expect(realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 })).rejects.toThrow(
      'Nenhum criador de empréstimo configurado para o tipo PROFESSOR',
    );
  });

  // Desenvolvida com TDD: estes testes foram escritos antes da implementação.
  describe('RN03: usuário com empréstimo atrasado não pode pegar outro livro', () => {
    it('não empresta a quem tem um empréstimo atrasado', async () => {
      dependencias.emprestimoRepository.listarEmAbertoPorUsuario.mockResolvedValue([
        emprestimoQueVenceEm(-1),
      ]);

      const resultado = realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 });

      await expect(resultado).rejects.toThrow(BusinessRuleError);
      await expect(resultado).rejects.toThrow('Usuário possui empréstimo atrasado');
      expect(dependencias.emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
    });

    it('confere o atraso (RN03) antes do limite de empréstimos (RN01)', async () => {
      dependencias.emprestimoRepository.listarEmAbertoPorUsuario.mockResolvedValue([
        emprestimoQueVenceEm(-2, 1),
        emprestimoQueVenceEm(3, 2),
        emprestimoQueVenceEm(5, 3),
      ]);

      await expect(realizarEmprestimo.executar({ usuarioId: 1, livroId: 1 })).rejects.toThrow(
        'Usuário possui empréstimo atrasado',
      );
    });
  });
});
