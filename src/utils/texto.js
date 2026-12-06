/**
 * Diz se `valor` contém `trecho`, sem diferenciar maiúsculas de minúsculas.
 * Sem trecho (filtro não informado), considera que contém.
 */
function contemTexto(valor, trecho) {
  if (!trecho) {
    return true;
  }
  return valor.toLowerCase().includes(trecho.toLowerCase());
}

module.exports = { contemTexto };
