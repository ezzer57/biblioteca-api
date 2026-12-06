const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const StatusEmprestimo = require('../../../../src/domain/entities/StatusEmprestimo');
const { BusinessRuleError, ValidationError } = require('../../../../src/domain/errors');

const EMPRESTADO_EM = new Date('2026-12-01T10:00:00Z');
const PREVISTO_PARA = new Date('2026-12-08T10:00:00Z');

function novoEmprestimo(extras = {}) {
  return new Emprestimo({
    livroId: 1,
    usuarioId: 1,
    dataEmprestimo: EMPRESTADO_EM,
    dataDevolucaoPrevista: PREVISTO_PARA,
    ...extras,
  });
}

describe('Emprestimo', () => {
  it('começa ATIVO, em aberto e sem data de devolução', () => {
    const emprestimo = novoEmprestimo();

    expect(emprestimo.status).toBe(StatusEmprestimo.ATIVO);
    expect(emprestimo.estaEmAberto()).toBe(true);
    expect(emprestimo.dataDevolucao).toBeNull();
  });

  it.each([
    ['sem livro', { livroId: undefined }],
    ['usuário com id zero', { usuarioId: 0 }],
    ['data de empréstimo inválida', { dataEmprestimo: new Date('não é data') }],
    ['devolução prevista antes do empréstimo', { dataDevolucaoPrevista: new Date('2026-11-30') }],
    ['data de devolução que não é data', { dataDevolucao: '2026-12-05' }],
    ['status desconhecido', { status: 'PERDIDO' }],
  ])('rejeita empréstimo %s', (_caso, extras) => {
    expect(() => novoEmprestimo(extras)).toThrow(ValidationError);
  });

  describe('atraso, calculado pela própria entidade', () => {
    it('não está atrasado até a data prevista', () => {
      expect(novoEmprestimo().estaAtrasado(PREVISTO_PARA)).toBe(false);
    });

    it('está atrasado depois da data prevista', () => {
      expect(novoEmprestimo().estaAtrasado(new Date('2026-12-08T10:00:01Z'))).toBe(true);
    });

    it('empréstimo devolvido nunca está atrasado', () => {
      const emprestimo = novoEmprestimo({
        status: StatusEmprestimo.DEVOLVIDO,
        dataDevolucao: new Date('2026-12-05T10:00:00Z'),
      });

      expect(emprestimo.estaAtrasado(new Date('2027-01-01T00:00:00Z'))).toBe(false);
    });

    it('atualizarStatus só marca ATRASADO depois do prazo, e ele continua em aberto', () => {
      const emprestimo = novoEmprestimo();

      emprestimo.atualizarStatus(new Date('2026-12-07T00:00:00Z'));
      expect(emprestimo.status).toBe(StatusEmprestimo.ATIVO);

      emprestimo.atualizarStatus(new Date('2026-12-09T00:00:00Z'));
      expect(emprestimo.status).toBe(StatusEmprestimo.ATRASADO);
      expect(emprestimo.estaEmAberto()).toBe(true);
    });
  });

  describe('devolver (RN06)', () => {
    it('marca DEVOLVIDO e grava a data da devolução', () => {
      const emprestimo = novoEmprestimo();
      const hoje = new Date('2026-12-05T15:00:00Z');

      emprestimo.devolver(hoje);

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);
      expect(emprestimo.dataDevolucao).toBe(hoje);
      expect(emprestimo.estaEmAberto()).toBe(false);
    });

    it('não devolve o mesmo empréstimo duas vezes', () => {
      const emprestimo = novoEmprestimo();
      emprestimo.devolver(new Date('2026-12-05T15:00:00Z'));

      expect(() => emprestimo.devolver(new Date('2026-12-06T15:00:00Z'))).toThrow(
        BusinessRuleError,
      );
    });
  });
});
