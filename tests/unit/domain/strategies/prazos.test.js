const PrazoDevolucaoStrategy = require('../../../../src/domain/strategies/PrazoDevolucaoStrategy');
const PrazoAlunoStrategy = require('../../../../src/domain/strategies/PrazoAlunoStrategy');
const PrazoProfessorStrategy = require('../../../../src/domain/strategies/PrazoProfessorStrategy');

describe('Strategies de prazo de devolução (RN02)', () => {
  const emprestadoEm = new Date('2026-12-01T10:00:00Z');

  it('aluno tem 7 dias, até o mesmo horário', () => {
    const prevista = new PrazoAlunoStrategy().calcularDataPrevista(emprestadoEm);

    expect(prevista).toEqual(new Date('2026-12-08T10:00:00Z'));
  });

  it('professor tem 14 dias, até o mesmo horário', () => {
    const prevista = new PrazoProfessorStrategy().calcularDataPrevista(emprestadoEm);

    expect(prevista).toEqual(new Date('2026-12-15T10:00:00Z'));
  });

  it('atravessa a virada do mês e do ano', () => {
    const prevista = new PrazoAlunoStrategy().calcularDataPrevista(
      new Date('2026-12-28T10:00:00Z'),
    );

    expect(prevista).toEqual(new Date('2027-01-04T10:00:00Z'));
  });

  it('não altera a data do empréstimo', () => {
    const data = new Date('2026-12-01T10:00:00Z');

    new PrazoProfessorStrategy().calcularDataPrevista(data);

    expect(data).toEqual(new Date('2026-12-01T10:00:00Z'));
  });

  it('as duas estratégias cumprem o contrato', () => {
    expect(new PrazoAlunoStrategy()).toBeInstanceOf(PrazoDevolucaoStrategy);
    expect(new PrazoProfessorStrategy()).toBeInstanceOf(PrazoDevolucaoStrategy);
  });

  it('o contrato sozinho não calcula prazo', () => {
    expect(() => new PrazoDevolucaoStrategy().calcularDataPrevista(emprestadoEm)).toThrow(
      'PrazoDevolucaoStrategy.calcularDataPrevista() não foi implementado',
    );
  });
});
