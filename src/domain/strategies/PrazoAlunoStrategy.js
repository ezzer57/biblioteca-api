const PrazoDevolucaoStrategy = require('./PrazoDevolucaoStrategy');
const { somarDias } = require('../datas');

const PRAZO_EM_DIAS = 7;

/** Prazo de devolução de alunos: 7 dias (RN02). */
class PrazoAlunoStrategy extends PrazoDevolucaoStrategy {
  calcularDataPrevista(dataEmprestimo) {
    return somarDias(dataEmprestimo, PRAZO_EM_DIAS);
  }
}

module.exports = PrazoAlunoStrategy;
