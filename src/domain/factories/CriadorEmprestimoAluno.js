const CriadorEmprestimo = require('./CriadorEmprestimo');
const PrazoAlunoStrategy = require('../strategies/PrazoAlunoStrategy');

/** Cria empréstimos de alunos, com o prazo de aluno. */
class CriadorEmprestimoAluno extends CriadorEmprestimo {
  criarPoliticaDePrazo() {
    return new PrazoAlunoStrategy();
  }
}

module.exports = CriadorEmprestimoAluno;
