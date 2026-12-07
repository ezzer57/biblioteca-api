const CriadorEmprestimo = require('./CriadorEmprestimo');
const PrazoProfessorStrategy = require('../strategies/PrazoProfessorStrategy');

/** Cria empréstimos de professores, com o prazo de professor. */
class CriadorEmprestimoProfessor extends CriadorEmprestimo {
  criarPoliticaDePrazo() {
    return new PrazoProfessorStrategy();
  }
}

module.exports = CriadorEmprestimoProfessor;
