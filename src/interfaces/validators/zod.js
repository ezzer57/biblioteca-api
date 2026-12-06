const { z } = require('zod');

// Configuração do Zod para toda a API, feita uma vez, quando este módulo é carregado. Por isso
// os validators importam o `z` daqui, e não direto do pacote.
// - Mensagens padrão em português do Brasil.
// - "Campo obrigatório" quando o campo não foi enviado, no lugar de "esperava um texto,
//   recebeu undefined".
// As mensagens escritas nos próprios schemas (como a do ISBN) têm prioridade sobre estas.
z.config(z.locales.ptBR());
z.config({
  customError: (issue) => (issue.input === undefined ? 'Campo obrigatório' : undefined),
});

module.exports = { z };
