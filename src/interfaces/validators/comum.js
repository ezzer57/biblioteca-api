const { z } = require('./zod');

/** Maior valor do tipo Int do banco (inteiro de 32 bits). Acima disso, o Prisma recusa o valor. */
const MAIOR_INTEIRO = 2_147_483_647;

const MENSAGEM_ID = 'O id deve ser um número inteiro positivo';

/**
 * Inteiro de 1 até MAIOR_INTEIRO, com uma só mensagem para fração, zero, negativo ou excesso.
 *
 * @param {import('zod').ZodNumber} numero schema de partida: `z.number()` para o corpo JSON ou
 *   `z.coerce.number()` para parâmetros e query string, que chegam como texto
 * @param {string} mensagem
 */
function inteiroPositivo(numero, mensagem) {
  return numero.int(mensagem).min(1, mensagem).max(MAIOR_INTEIRO, mensagem);
}

/** Parâmetro de rota `:id`. Chega como texto e sai como número. */
const idParamsSchema = z.object({
  id: inteiroPositivo(z.coerce.number(MENSAGEM_ID), MENSAGEM_ID),
});

/** Texto obrigatório: tira os espaços das pontas e não aceita texto vazio. */
function textoObrigatorio() {
  return z.string().trim().min(1, 'Não pode ficar vazio');
}

/** Filtro de texto opcional da query string, como em `?titulo=limpo`. */
function filtroDeTexto() {
  return z.string().trim().optional();
}

module.exports = {
  MAIOR_INTEIRO,
  inteiroPositivo,
  idParamsSchema,
  textoObrigatorio,
  filtroDeTexto,
};
