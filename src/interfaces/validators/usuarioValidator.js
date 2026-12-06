const { z } = require('./zod');
const TipoUsuario = require('../../domain/entities/TipoUsuario');
const { textoObrigatorio, filtroDeTexto } = require('./comum');

/**
 * Corpo de POST /usuarios e PUT /usuarios/:id. O e-mail é guardado em minúsculas, para que
 * "Ana@Escola.com" e "ana@escola.com" contem como o mesmo e-mail (RN07).
 */
const usuarioBodySchema = z.object({
  nome: textoObrigatorio(),
  matricula: textoObrigatorio(),
  email: z.string().trim().toLowerCase().regex(z.regexes.email, 'E-mail inválido'),
  tipo: z.enum(TipoUsuario),
});

/** Query string de GET /usuarios: trecho do nome e tipo, ambos opcionais. */
const listarUsuariosQuerySchema = z.object({
  nome: filtroDeTexto(),
  tipo: z.enum(TipoUsuario).optional(),
});

module.exports = { usuarioBodySchema, listarUsuariosQuerySchema };
