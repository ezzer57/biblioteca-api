const { ValidationError } = require('./errors');

// Verificações usadas pelas entidades para proteger as próprias invariantes.
// O formato da entrada HTTP é validado antes, pelo Zod (camada interfaces); estas checagens
// garantem que nenhuma entidade inválida seja criada, venha o dado de onde vier.

function exigirTexto(valor, campo) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ValidationError(`O campo ${campo} é obrigatório`);
  }
}

function exigirInteiro(valor, campo, minimo) {
  if (!Number.isInteger(valor) || valor < minimo) {
    throw new ValidationError(
      `O campo ${campo} deve ser um número inteiro maior ou igual a ${minimo}`,
    );
  }
}

function exigirData(valor, campo) {
  if (!(valor instanceof Date) || Number.isNaN(valor.getTime())) {
    throw new ValidationError(`O campo ${campo} deve ser uma data válida`);
  }
}

function exigirOpcao(valor, campo, opcoes) {
  const permitidos = Object.values(opcoes);
  if (!permitidos.includes(valor)) {
    throw new ValidationError(
      `O campo ${campo} deve ser um destes valores: ${permitidos.join(', ')}`,
    );
  }
}

module.exports = { exigirTexto, exigirInteiro, exigirData, exigirOpcao };
