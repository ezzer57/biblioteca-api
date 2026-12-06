// Roda antes de `npm start`, `npm run dev` e `npm run db:seed` (scripts pre* do package.json).
// Faz um clone novo funcionar com `npm install && npm start`: cria o .env a partir do
// .env.example, se ainda não existir, e aplica no SQLite as migrations que estiverem pendentes.
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const raiz = path.resolve(__dirname, '..');
const arquivoEnv = path.join(raiz, '.env');

if (!fs.existsSync(arquivoEnv)) {
  fs.copyFileSync(path.join(raiz, '.env.example'), arquivoEnv);
  console.log('Arquivo .env criado a partir do .env.example');
}

execSync('npx prisma migrate deploy', { cwd: raiz, stdio: 'inherit' });
