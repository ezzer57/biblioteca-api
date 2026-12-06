const PrazoDevolucaoStrategy = require('./PrazoDevolucaoStrategy');
const { somarDias } = require('../datas');

const PRAZO_EM_DIAS = 14;

/** Prazo de devolução de professores: 14 dias (RN02). */
class PrazoProfessorStrategy extends PrazoDevolucaoStrategy {
  calcularDataPrevista(dataEmprestimo) {
    return somarDias(dataEmprestimo, PRAZO_EM_DIAS);
  }
}

module.exports = PrazoProfessorStrategy;
