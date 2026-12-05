/**
 * Composition Root: o único lugar do projeto que conhece as implementações concretas.
 *
 * Cada dependência é criada aqui e entregue pelo construtor de quem precisa dela
 * (repository -> caso de uso -> controller). As demais camadas recebem abstrações e
 * nunca instanciam infraestrutura, o que aplica a Inversão de Dependência (DIP).
 *
 * Exemplo do que entra aqui na Fase 1:
 *
 *   const prisma = Database.getInstance();
 *   const livroRepository = new PrismaLivroRepository(prisma);
 *   const criarLivro = new CriarLivro({ livroRepository });
 *   const livroController = new LivroController({ criarLivro });
 *   return { livroController };
 *
 * @returns {object} controllers e demais dependências usadas pelas rotas
 */
function buildContainer() {
  return {};
}

module.exports = { buildContainer };
