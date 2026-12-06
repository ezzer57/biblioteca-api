const { z } = require('./zod');

/** Maior valor do tipo Int do banco (inteiro de 32 bits). Acima disso, o Prisma recusa o valor. */
const MAIOR_INTEIRO = 2_147_483_647;

const MENSAGEM_ID = 'O id deve ser um número inteiro positivo';

/** Parâmetro de rota `:id`. Chega como texto e sai como número. */
const idParamsSchema = z.object({
  id: z.coerce
    .number(MENSAGEM_ID)
    .int(MENSAGEM_ID)
    .min(1, MENSAGEM_ID)
    .max(MAIOR_INTEIRO, MENSAGEM_ID),
});

/** Texto obrigatório: tira os espaços das pontas e não aceita texto vazio. */
function textoObrigatorio() {
  return z.string().trim().min(1, 'Não pode ficar vazio');
}

/** Filtro de texto opcional da query string, como em `?titulo=limpo`. */
function filtroDeTexto() {
  return z.string().trim().optional();
}

module.exports = { MAIOR_INTEIRO, idParamsSchema, textoObrigatorio, filtroDeTexto };
