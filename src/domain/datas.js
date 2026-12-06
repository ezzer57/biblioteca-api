/**
 * Nova data `dias` depois de `data`, no mesmo horário. A conta é feita em UTC, então mudanças
 * de horário (como o horário de verão) não alteram o resultado. Não modifica `data`.
 *
 * @param {Date} data
 * @param {number} dias
 * @returns {Date}
 */
function somarDias(data, dias) {
  const resultado = new Date(data.getTime());
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado;
}

module.exports = { somarDias };
