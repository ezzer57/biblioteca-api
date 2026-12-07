const DevolverEmprestimo = require('../../../../src/application/useCases/emprestimos/DevolverEmprestimo');
const ListarEmprestimos = require('../../../../src/application/useCases/emprestimos/ListarEmprestimos');
const BuscarEmprestimo = require('../../../../src/application/useCases/emprestimos/BuscarEmprestimo');
const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const Livro = require('../../../../src/domain/entities/Livro');
const { BusinessRuleError, NotFoundError } = require('../../../../src/domain/errors');
const { dadosDeLivro } = require('../../../helpers/dados');

const HOJE = new Date('2026-12-10T10:00:00Z');
const dateProvider = { hoje: () => HOJE };

/** Datas de um empréstimo que, em HOJE, já passou da devolução prevista. */
const VENCIDO_EM_HOJE = {
  dataEmprestimo: new Date('2026-11-25T10:00:00Z'),
  dataDevolucaoPrevista: new Date('2026-12-02T10:00:00Z'),
};

/** Empréstimo em aberto que, em HOJE, ainda está no prazo. */
function novoEmprestimo(extras = {}) {
  return new Emprestimo({
    id: 1,
    livroId: 1,
    usuarioId: 1,
    dataEmprestimo: new Date('2026-12-05T10:00:00Z'),
    dataDevolucaoPrevista: new Date('2026-12-12T10:00:00Z'),
    ...extras,
  });
}

describe('Casos de uso de empréstimos', () => {
  let emprestimoRepository;
  let livroRepository;

  beforeEach(() => {
    emprestimoRepository = {
      buscarPorId: jest.fn().mockResolvedValue(null),
      listar: jest.fn().mockResolvedValue([]),
      registrarDevolucao: jest.fn(async (emprestimo) => emprestimo),
    };
    livroRepository = {
      buscarPorId: jest
        .fn()
        .mockResolvedValue(
          new Livro(dadosDeLivro({ id: 1, quantidadeTotal: 2, quantidadeDisponivel: 1 })),
        ),
    };
  });

  describe('DevolverEmprestimo', () => {
    const devolverEmprestimo = () =>
      new DevolverEmprestimo({ emprestimoRepository, livroRepository, dateProvider });

    it('marca DEVOLVIDO, repõe o exemplar e grava devolução e estoque juntos', async () => {
      emprestimoRepository.buscarPorId.mockResolvedValue(novoEmprestimo());

      const emprestimo = await devolverEmprestimo().executar({ id: 1 });

      expect(emprestimo).toMatchObject({ status: 'DEVOLVIDO', dataDevolucao: HOJE });
      const [, livroGravado] = emprestimoRepository.registrarDevolucao.mock.calls[0];
      expect(livroGravado.quantidadeDisponivel).toBe(2); // RN04: o exemplar voltou
    });

    it('também aceita a devolução de um empréstimo atrasado', async () => {
      emprestimoRepository.buscarPorId.mockResolvedValue(novoEmprestimo(VENCIDO_EM_HOJE));

      await expect(devolverEmprestimo().executar({ id: 1 })).resolves.toMatchObject({
        status: 'DEVOLVIDO',
      });
    });

    it('lança NotFoundError quando o empréstimo não existe', async () => {
      await expect(devolverEmprestimo().executar({ id: 9 })).rejects.toThrow(NotFoundError);
      expect(emprestimoRepository.registrarDevolucao).not.toHaveBeenCalled();
    });

    it('não devolve o mesmo empréstimo duas vezes (RN06)', async () => {
      emprestimoRepository.buscarPorId.mockResolvedValue(
        novoEmprestimo({ status: 'DEVOLVIDO', dataDevolucao: new Date('2026-12-08T10:00:00Z') }),
      );

      const resultado = devolverEmprestimo().executar({ id: 1 });

      await expect(resultado).rejects.toThrow(BusinessRuleError);
      await expect(resultado).rejects.toThrow('Este empréstimo já foi devolvido');
      expect(livroRepository.buscarPorId).not.toHaveBeenCalled();
      expect(emprestimoRepository.registrarDevolucao).not.toHaveBeenCalled();
    });
  });

  describe('ListarEmprestimos', () => {
    const listarEmprestimos = () => new ListarEmprestimos({ emprestimoRepository, dateProvider });

    beforeEach(() => {
      emprestimoRepository.listar.mockResolvedValue([
        novoEmprestimo({ id: 1 }),
        novoEmprestimo({ id: 2, ...VENCIDO_EM_HOJE }),
        novoEmprestimo({
          id: 3,
          status: 'DEVOLVIDO',
          dataDevolucao: new Date('2026-12-06T10:00:00Z'),
        }),
      ]);
    });

    it('calcula o status de cada empréstimo para hoje', async () => {
      const emprestimos = await listarEmprestimos().executar();

      expect(emprestimos.map(({ id, status }) => [id, status])).toEqual([
        [1, 'ATIVO'],
        [2, 'ATRASADO'],
        [3, 'DEVOLVIDO'],
      ]);
    });

    it.each([
      ['ATIVO', [1]],
      ['ATRASADO', [2]],
      ['DEVOLVIDO', [3]],
    ])('filtra pelo status %s já calculado', async (status, ids) => {
      const emprestimos = await listarEmprestimos().executar({ status });

      expect(emprestimos.map((emprestimo) => emprestimo.id)).toEqual(ids);
    });

    it('repassa ao repository só os filtros de usuário e livro', async () => {
      await listarEmprestimos().executar({ status: 'ATIVO', usuarioId: 1, livroId: 2 });

      expect(emprestimoRepository.listar).toHaveBeenCalledWith({ usuarioId: 1, livroId: 2 });
    });
  });

  describe('BuscarEmprestimo', () => {
    const buscarEmprestimo = () => new BuscarEmprestimo({ emprestimoRepository, dateProvider });

    it('devolve o empréstimo com o status calculado para hoje', async () => {
      emprestimoRepository.buscarPorId.mockResolvedValue(novoEmprestimo(VENCIDO_EM_HOJE));

      const emprestimo = await buscarEmprestimo().executar({ id: 1 });

      expect(emprestimo.status).toBe('ATRASADO');
      expect(emprestimoRepository.buscarPorId).toHaveBeenCalledWith(1);
    });

    it('lança NotFoundError quando o empréstimo não existe', async () => {
      const resultado = buscarEmprestimo().executar({ id: 9 });

      await expect(resultado).rejects.toThrow(NotFoundError);
      await expect(resultado).rejects.toThrow('Empréstimo 9 não encontrado');
    });
  });
});
