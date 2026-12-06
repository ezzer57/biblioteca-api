// O PrismaClient de verdade é trocado por um falso (jest.mock): o teste confere só o
// comportamento do Singleton, sem abrir conexão com o banco.
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({ $disconnect: jest.fn() })),
}));

const { PrismaClient } = require('@prisma/client');
const Database = require('../../../src/infrastructure/database/Database');

describe('Database (Singleton)', () => {
  afterEach(async () => {
    await Database.desconectar();
  });

  it('getInstance devolve sempre o mesmo PrismaClient', () => {
    const primeira = Database.getInstance();
    const segunda = Database.getInstance();

    expect(segunda).toBe(primeira);
    expect(PrismaClient).toHaveBeenCalledTimes(1);
  });

  it('desconectar fecha o cliente, e a próxima chamada cria outro', async () => {
    const primeira = Database.getInstance();

    await Database.desconectar();

    expect(primeira.$disconnect).toHaveBeenCalledTimes(1);
    expect(Database.getInstance()).not.toBe(primeira);
  });

  it('desconectar sem cliente criado não faz nada', async () => {
    await expect(Database.desconectar()).resolves.toBeUndefined();
    expect(PrismaClient).not.toHaveBeenCalled();
  });
});
