const CriadorEmprestimo = require('../../../../src/domain/factories/CriadorEmprestimo');
const CriadorEmprestimoAluno = require('../../../../src/domain/factories/CriadorEmprestimoAluno');
const CriadorEmprestimoProfessor = require('../../../../src/domain/factories/CriadorEmprestimoProfessor');
const PrazoAlunoStrategy = require('../../../../src/domain/strategies/PrazoAlunoStrategy');
const PrazoProfessorStrategy = require('../../../../src/domain/strategies/PrazoProfessorStrategy');
const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const Livro = require('../../../../src/domain/entities/Livro');
const Usuario = require('../../../../src/domain/entities/Usuario');
const { dadosDeLivro, dadosDeUsuario } = require('../../../helpers/dados');

describe('Criadores de empréstimo (Factory Method)', () => {
  const usuario = new Usuario(dadosDeUsuario({ id: 5 }));
  const livro = new Livro(dadosDeLivro({ id: 9 }));
  const dataEmprestimo = new Date('2026-12-01T10:00:00Z');

  it('o criador de aluno monta um empréstimo ATIVO com 7 dias de prazo', () => {
    const emprestimo = new CriadorEmprestimoAluno().criar({ usuario, livro, dataEmprestimo });

    expect(emprestimo).toBeInstanceOf(Emprestimo);
    expect(emprestimo).toMatchObject({
      id: null,
      usuarioId: 5,
      livroId: 9,
      dataEmprestimo,
      dataDevolucaoPrevista: new Date('2026-12-08T10:00:00Z'),
      dataDevolucao: null,
      status: 'ATIVO',
    });
  });

  it('o criador de professor monta o empréstimo com 14 dias de prazo', () => {
    const emprestimo = new CriadorEmprestimoProfessor().criar({ usuario, livro, dataEmprestimo });

    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-12-15T10:00:00Z'));
  });

  it('cada subclasse escolhe a sua política de prazo no factory method', () => {
    expect(new CriadorEmprestimoAluno().criarPoliticaDePrazo()).toBeInstanceOf(PrazoAlunoStrategy);
    expect(new CriadorEmprestimoProfessor().criarPoliticaDePrazo()).toBeInstanceOf(
      PrazoProfessorStrategy,
    );
  });

  it('criar() usa a política que o factory method devolver, sem conhecer as concretas', () => {
    class CriadorComPrazoFixo extends CriadorEmprestimo {
      criarPoliticaDePrazo() {
        return { calcularDataPrevista: () => new Date('2027-01-01T00:00:00Z') };
      }
    }

    const emprestimo = new CriadorComPrazoFixo().criar({ usuario, livro, dataEmprestimo });

    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2027-01-01T00:00:00Z'));
  });

  it('o criador base não escolhe política sozinho', () => {
    expect(() => new CriadorEmprestimo().criar({ usuario, livro, dataEmprestimo })).toThrow(
      'CriadorEmprestimo.criarPoliticaDePrazo() não foi implementado',
    );
  });
});
