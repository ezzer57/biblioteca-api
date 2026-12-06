const LivroRepository = require('../../../src/domain/repositories/LivroRepository');
const UsuarioRepository = require('../../../src/domain/repositories/UsuarioRepository');
const EmprestimoRepository = require('../../../src/domain/repositories/EmprestimoRepository');
const PrismaLivroRepository = require('../../../src/infrastructure/repositories/prisma/PrismaLivroRepository');
const PrismaUsuarioRepository = require('../../../src/infrastructure/repositories/prisma/PrismaUsuarioRepository');
const PrismaEmprestimoRepository = require('../../../src/infrastructure/repositories/prisma/PrismaEmprestimoRepository');
const InMemoryLivroRepository = require('../../../src/infrastructure/repositories/memoria/InMemoryLivroRepository');
const InMemoryUsuarioRepository = require('../../../src/infrastructure/repositories/memoria/InMemoryUsuarioRepository');
const InMemoryEmprestimoRepository = require('../../../src/infrastructure/repositories/memoria/InMemoryEmprestimoRepository');

// Os contratos fazem o papel de interfaces. Estes testes garantem duas coisas: um método
// esquecido falha alto (em vez de devolver undefined em silêncio), e as duas implementações,
// com Prisma e em memória, oferecem todos os métodos do contrato.
describe.each([
  {
    contrato: LivroRepository,
    implementacoes: [PrismaLivroRepository, InMemoryLivroRepository],
  },
  {
    contrato: UsuarioRepository,
    implementacoes: [PrismaUsuarioRepository, InMemoryUsuarioRepository],
  },
  {
    contrato: EmprestimoRepository,
    implementacoes: [PrismaEmprestimoRepository, InMemoryEmprestimoRepository],
  },
])('contrato $contrato.name', ({ contrato: Contrato, implementacoes }) => {
  const metodos = Object.getOwnPropertyNames(Contrato.prototype).filter(
    (nome) => nome !== 'constructor',
  );

  it.each(metodos)('%s lança erro enquanto não for implementado', async (metodo) => {
    await expect(new Contrato()[metodo]()).rejects.toThrow(
      `${Contrato.name}.${metodo}() não foi implementado`,
    );
  });

  it.each(implementacoes.map((Implementacao) => [Implementacao.name, Implementacao]))(
    '%s estende o contrato e implementa todos os métodos',
    (_nome, Implementacao) => {
      expect(Implementacao.prototype).toBeInstanceOf(Contrato);
      for (const metodo of metodos) {
        expect(Object.hasOwn(Implementacao.prototype, metodo)).toBe(true);
      }
    },
  );
});
