const { z } = require('./zod');
const { MAIOR_INTEIRO, textoObrigatorio, filtroDeTexto } = require('./comum');

/** ISBN-10 (cujo último caractere pode ser X) ou ISBN-13, só com dígitos, sem traços. */
const FORMATO_ISBN = /^(\d{9}[\dX]|\d{13})$/;

/**
 * Corpo de POST /livros e PUT /livros/:id. A quantidade disponível é controlada pelo sistema:
 * se o cliente mandar, o campo é descartado.
 */
const livroBodySchema = z.object({
  titulo: textoObrigatorio(),
  autor: textoObrigatorio(),
  isbn: z
    .string()
    .trim()
    .toUpperCase()
    .regex(FORMATO_ISBN, 'Deve ter 10 ou 13 dígitos, sem traços (no ISBN-10, o último pode ser X)'),
  categoria: textoObrigatorio(),
  quantidadeTotal: z
    .number()
    .int('Deve ser um número inteiro')
    .min(1, 'Deve ser no mínimo 1')
    .max(MAIOR_INTEIRO, `Deve ser no máximo ${MAIOR_INTEIRO}`),
});

/** Query string de GET /livros: filtros opcionais por trecho do texto. */
const listarLivrosQuerySchema = z.object({
  titulo: filtroDeTexto(),
  autor: filtroDeTexto(),
  categoria: filtroDeTexto(),
});

module.exports = { livroBodySchema, listarLivrosQuerySchema };
