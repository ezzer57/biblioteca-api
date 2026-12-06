/**
 * Strategy (GoF): contrato do cálculo da data prevista de devolução (RN02).
 *
 * Cada tipo de usuário tem a sua estratégia, e quem precisa do prazo (o criador de empréstimos)
 * conhece só este contrato. Um tipo novo de usuário, ou uma regra nova de prazo (contar só dias
 * úteis, por exemplo), entra como uma classe nova, sem alterar quem usa (aberto/fechado).
 */
class PrazoDevolucaoStrategy {
  /**
   * @param {Date} dataEmprestimo
   * @returns {Date} data prevista de devolução
   */
  calcularDataPrevista(dataEmprestimo) {
    throw new Error('PrazoDevolucaoStrategy.calcularDataPrevista() não foi implementado');
  }
}

module.exports = PrazoDevolucaoStrategy;
