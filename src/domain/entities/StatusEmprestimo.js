/** Situações de um empréstimo. ATRASADO é calculado pela entidade a partir da data prevista. */
const StatusEmprestimo = Object.freeze({
  ATIVO: 'ATIVO',
  DEVOLVIDO: 'DEVOLVIDO',
  ATRASADO: 'ATRASADO',
});

module.exports = StatusEmprestimo;
