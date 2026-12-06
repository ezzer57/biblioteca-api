const { PrismaClient } = require('@prisma/client');

/**
 * Padrão GoF Singleton: uma única instância do PrismaClient para toda a aplicação.
 *
 * Problema: cada `new PrismaClient()` cria o próprio pool de conexões e motor de consultas.
 * Se cada repository criasse o seu, a aplicação desperdiçaria recursos e, no SQLite, várias
 * conexões disputariam o mesmo arquivo de banco.
 *
 * Solução: a classe guarda a instância e `getInstance()` devolve sempre a mesma. Quem monta
 * os repositories (src/container.js) pede a conexão por aqui.
 */
class Database {
  static #instancia = null;

  /** @returns {PrismaClient} */
  static getInstance() {
    if (!Database.#instancia) {
      Database.#instancia = new PrismaClient();
    }
    return Database.#instancia;
  }

  static async desconectar() {
    if (Database.#instancia) {
      await Database.#instancia.$disconnect();
      Database.#instancia = null;
    }
  }
}

module.exports = Database;
