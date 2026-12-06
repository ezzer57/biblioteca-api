const StatusEmprestimo = require('./StatusEmprestimo');
const { BusinessRuleError, ValidationError } = require('../errors');
const { exigirInteiro, exigirData, exigirOpcao } = require('../validacoes');

/**
 * Entidade Empréstimo. Sabe se está em aberto ou atrasado a partir das próprias datas
 * (GRASP Information Expert), então o status ATRASADO não depende de rotina agendada.
 */
class Emprestimo {
  constructor({
    id = null,
    livroId,
    usuarioId,
    dataEmprestimo,
    dataDevolucaoPrevista,
    dataDevolucao = null,
    status = StatusEmprestimo.ATIVO,
  }) {
    exigirInteiro(livroId, 'livroId', 1);
    exigirInteiro(usuarioId, 'usuarioId', 1);
    exigirData(dataEmprestimo, 'dataEmprestimo');
    exigirData(dataDevolucaoPrevista, 'dataDevolucaoPrevista');
    if (dataDevolucao !== null) {
      exigirData(dataDevolucao, 'dataDevolucao');
    }
    exigirOpcao(status, 'status', StatusEmprestimo);
    if (dataDevolucaoPrevista < dataEmprestimo) {
      throw new ValidationError('A devolução prevista não pode ser anterior ao empréstimo');
    }

    this.id = id;
    this.livroId = livroId;
    this.usuarioId = usuarioId;
    this.dataEmprestimo = dataEmprestimo;
    this.dataDevolucaoPrevista = dataDevolucaoPrevista;
    this.dataDevolucao = dataDevolucao;
    this.status = status;
  }

  /** Em aberto = ainda não devolvido (ATIVO ou ATRASADO). */
  estaEmAberto() {
    return this.status !== StatusEmprestimo.DEVOLVIDO;
  }

  /** @param {Date} hoje */
  estaAtrasado(hoje) {
    return this.estaEmAberto() && hoje > this.dataDevolucaoPrevista;
  }

  /** Passa para ATRASADO quando o prazo já venceu. @param {Date} hoje */
  atualizarStatus(hoje) {
    if (this.estaAtrasado(hoje)) {
      this.status = StatusEmprestimo.ATRASADO;
    }
  }

  /** RN06: um empréstimo só pode ser devolvido uma vez. @param {Date} hoje */
  devolver(hoje) {
    if (!this.estaEmAberto()) {
      throw new BusinessRuleError('Este empréstimo já foi devolvido');
    }
    exigirData(hoje, 'dataDevolucao');
    this.status = StatusEmprestimo.DEVOLVIDO;
    this.dataDevolucao = hoje;
  }
}

module.exports = Emprestimo;
