// Gera o swagger.json da raiz do projeto: `npm run swagger`.
//
// O swagger-autogen lê as rotas a partir do src/app.js e junta os comentários `#swagger` de
// cada uma com o documento base (scripts/swagger/documento.js). Rode de novo sempre que mudar
// uma rota ou a documentação; um teste avisa se o swagger.json ficar desatualizado.
const fs = require('node:fs');
const path = require('node:path');
const swaggerAutogen = require('swagger-autogen');
const documento = require('./documento');

const RAIZ = path.resolve(__dirname, '..', '..');
const ARQUIVO_PADRAO = path.join(RAIZ, 'swagger.json');
// Com barras invertidas (Windows), o swagger-autogen não acha os arquivos que o app.js importa.
const ENTRADA = path.join(RAIZ, 'src', 'app.js').split(path.sep).join('/');

const OPCOES = {
  openapi: '3.0.0',
  disableLogs: true,
  writeOutputFile: false,
  // Os handlers leem `req.validado` e ficam nos controllers: a detecção automática de corpo,
  // query, cabeçalhos e respostas não acharia nada certo. Tudo vem dos comentários `#swagger`.
  autoBody: false,
  autoQuery: false,
  autoHeaders: false,
  autoResponse: false,
};

/**
 * Numa resposta com `$ref`, o swagger-autogen acrescenta uma descrição padrão em inglês
 * ("Not Found"), que o OpenAPI ignora. Tirá-la deixa o arquivo igual ao que foi escrito.
 */
function manterSoAsReferencias(doc) {
  for (const operacoes of Object.values(doc.paths)) {
    for (const operacao of Object.values(operacoes)) {
      for (const [codigo, resposta] of Object.entries(operacao.responses ?? {})) {
        if (resposta.$ref) {
          operacao.responses[codigo] = { $ref: resposta.$ref };
        }
      }
    }
  }
  return doc;
}

/**
 * @param {{ gravarEm?: string | null }} [opcoes] onde gravar o JSON; `null` só devolve o
 *   documento, sem gravar (usado pelo teste que confere se o swagger.json está atualizado)
 * @returns {Promise<object>} o documento OpenAPI
 */
async function gerarSwagger({ gravarEm = ARQUIVO_PADRAO } = {}) {
  const resultado = await swaggerAutogen(OPCOES)(ARQUIVO_PADRAO, [ENTRADA], documento);
  if (!resultado?.success) {
    throw new Error('O swagger-autogen não conseguiu gerar a documentação');
  }

  // Ida e volta pelo JSON: o documento fica igual ao que é gravado no arquivo.
  const doc = manterSoAsReferencias(JSON.parse(JSON.stringify(resultado.data)));
  if (gravarEm) {
    fs.writeFileSync(gravarEm, `${JSON.stringify(doc, null, 2)}\n`);
  }
  return doc;
}

if (require.main === module) {
  gerarSwagger()
    .then((doc) => {
      const total = Object.values(doc.paths).reduce(
        (soma, ops) => soma + Object.keys(ops).length,
        0,
      );
      console.log(`swagger.json gerado com ${total} endpoints`);
    })
    .catch((erro) => {
      console.error(erro.message);
      process.exitCode = 1;
    });
}

module.exports = { gerarSwagger };
