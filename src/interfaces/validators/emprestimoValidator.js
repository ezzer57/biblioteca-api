const { z } = require('./zod');
const StatusEmprestimo = require('../../domain/entities/StatusEmprestimo');
const { inteiroPositivo } = require('./comum');

const MENSAGEM_ID = 'Deve ser um número inteiro positivo';

/**
 * Corpo de POST /emprestimos: quem pega o livro e qual livro. Datas, prazo e status são
 * calculados pelo sistema (RN02); se o cliente mandar, os campos são descartados.
 */
const emprestimoBodySchema = z.object({
  usuarioId: inteiroPositivo(z.number(), MENSAGEM_ID),
  livroId: inteiroPositivo(z.number(), MENSAGEM_ID),
});

/**
 * Query string de GET /emprestimos: status, usuário e livro, todos opcionais. Os ids chegam
 * como texto e saem como número.
 */
const listarEmprestimosQuerySchema = z.object({
  status: z.enum(StatusEmprestimo).optional(),
  usuarioId: inteiroPositivo(z.coerce.number(MENSAGEM_ID), MENSAGEM_ID).optional(),
  livroId: inteiroPositivo(z.coerce.number(MENSAGEM_ID), MENSAGEM_ID).optional(),
});

module.exports = { emprestimoBodySchema, listarEmprestimosQuerySchema };
