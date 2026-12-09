// Os mesmos testes rodam nas duas implementações dos repositories: em memória (usada nos testes
// das rotas) e com Prisma (usada pela API de verdade). Passar nos dois mostra que elas cumprem
// o mesmo contrato e podem ser trocadas uma pela outra (Liskov). A versão com Prisma usa um
// banco SQLite só destes testes, criado pelas migrations no começo e apagado no fim.
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const Database = require('../../src/infrastructure/database/Database');
const { criarRepositoriesEmMemoria, criarRepositoriesPrisma } = require('../../src/container');
const Livro = require('../../src/domain/entities/Livro');
const Usuario = require('../../src/domain/entities/Usuario');
const Emprestimo = require('../../src/domain/entities/Emprestimo');
const StatusEmprestimo = require('../../src/domain/entities/StatusEmprestimo');
const TipoUsuario = require('../../src/domain/entities/TipoUsuario');
const { dadosDeLivro, dadosDeUsuario } = require('../helpers/dados');

const RAIZ = path.join(__dirname, '..', '..');

// Caminho relativo à pasta prisma/, como o do dev.db. O .gitignore já ignora arquivos .db.
const URL_DO_BANCO_DE_TESTE = 'file:./teste.db';
const ARQUIVOS_DO_BANCO_DE_TESTE = ['teste.db', 'teste.db-journal'].map((nome) =>
  path.join(RAIZ, 'prisma', nome),
);

function apagarBancoDeTeste() {
  for (const arquivo of ARQUIVOS_DO_BANCO_DE_TESTE) {
    fs.rmSync(arquivo, { force: true });
  }
}

const emMemoria = {
  iniciar() {},
  // Cada chamada cria repositories novos, já vazios.
  novosRepositories: async () => criarRepositoriesEmMemoria(),
  encerrar() {},
};

const comPrisma = {
  urlOriginal: undefined,

  iniciar() {
    apagarBancoDeTeste();
    this.urlOriginal = process.env.DATABASE_URL;
    // O Database (Singleton) cria o PrismaClient a partir desta variável.
    process.env.DATABASE_URL = URL_DO_BANCO_DE_TESTE;
    execSync('npx prisma migrate deploy', { cwd: RAIZ, env: process.env, stdio: 'pipe' });
  },

  // Monta os repositories pelo mesmo caminho da API (container e Singleton), com o banco vazio.
  // Os empréstimos saem primeiro por causa das chaves estrangeiras.
  async novosRepositories() {
    const prisma = Database.getInstance();
    await prisma.emprestimo.deleteMany();
    await prisma.livro.deleteMany();
    await prisma.usuario.deleteMany();
    return criarRepositoriesPrisma();
  },

  async encerrar() {
    await Database.desconectar();
    apagarBancoDeTeste();
    if (this.urlOriginal === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = this.urlOriginal;
    }
  },
};

const DDD = {
  titulo: 'Domain-Driven Design',
  autor: 'Eric Evans',
  isbn: '9780321125217',
  categoria: 'Arquitetura de software',
};

describe.each([
  ['em memória', emMemoria],
  ['com Prisma (SQLite)', comPrisma],
])('Repositories %s', (_nome, implementacao) => {
  let repos;

  beforeAll(() => implementacao.iniciar(), 60_000);
  afterAll(() => implementacao.encerrar());
  beforeEach(async () => {
    repos = await implementacao.novosRepositories();
  });

  describe('LivroRepository', () => {
    const criar = (extras) => repos.livroRepository.criar(new Livro(dadosDeLivro(extras)));

    it('criar devolve o livro salvo, já com id', async () => {
      const livro = await criar();

      expect(livro).toBeInstanceOf(Livro);
      expect(livro).toEqual({ ...dadosDeLivro(), id: expect.any(Number), quantidadeDisponivel: 3 });
    });

    it('busca por id e por ISBN, e devolve null quando não encontra', async () => {
      const livro = await criar();

      expect(await repos.livroRepository.buscarPorId(livro.id)).toEqual(livro);
      expect(await repos.livroRepository.buscarPorIsbn(livro.isbn)).toEqual(livro);
      expect(await repos.livroRepository.buscarPorId(livro.id + 1)).toBeNull();
      expect(await repos.livroRepository.buscarPorIsbn('9780000000000')).toBeNull();
    });

    it('lista todos, na ordem em que foram criados', async () => {
      const codigoLimpo = await criar();
      const ddd = await criar(DDD);

      expect(await repos.livroRepository.listar()).toEqual([codigoLimpo, ddd]);
    });

    // Só letras sem acento: com acento, o SQLite diferencia maiúsculas de minúsculas (limitação
    // registrada nas decisões do docs/modelagem.md).
    it('filtra por trecho do título, do autor e da categoria, sem diferenciar maiúsculas', async () => {
      const codigoLimpo = await criar();
      const ddd = await criar(DDD);

      expect(await repos.livroRepository.listar({ titulo: 'LIMPO' })).toEqual([codigoLimpo]);
      expect(await repos.livroRepository.listar({ autor: 'evans' })).toEqual([ddd]);
      expect(await repos.livroRepository.listar({ categoria: 'arquitetura' })).toEqual([ddd]);
      expect(await repos.livroRepository.listar({ titulo: 'design', autor: 'martin' })).toEqual([]);
    });

    it('atualizar grava os novos dados', async () => {
      const livro = await criar();
      livro.atualizarDados({
        ...dadosDeLivro(),
        titulo: 'Código Limpo, 2ª edição',
        quantidadeTotal: 5,
      });

      expect(await repos.livroRepository.atualizar(livro)).toEqual(livro);
      expect(await repos.livroRepository.buscarPorId(livro.id)).toEqual(livro);
    });

    it('remover apaga o livro', async () => {
      const livro = await criar();

      await repos.livroRepository.remover(livro.id);

      expect(await repos.livroRepository.buscarPorId(livro.id)).toBeNull();
    });

    it('mudar o livro devolvido não muda o que está salvo', async () => {
      const livro = await criar();

      livro.emprestar();

      expect((await repos.livroRepository.buscarPorId(livro.id)).quantidadeDisponivel).toBe(3);
    });
  });

  describe('UsuarioRepository', () => {
    const criar = (extras) => repos.usuarioRepository.criar(new Usuario(dadosDeUsuario(extras)));
    const PROFESSORA = {
      nome: 'Carla Mendes',
      matricula: 'P1001',
      email: 'carla.mendes@example.com',
      tipo: TipoUsuario.PROFESSOR,
    };

    it('criar devolve o usuário salvo, já com id', async () => {
      const usuario = await criar();

      expect(usuario).toBeInstanceOf(Usuario);
      expect(usuario).toEqual({ ...dadosDeUsuario(), id: expect.any(Number) });
    });

    it('busca por id, matrícula e e-mail, e devolve null quando não encontra', async () => {
      const usuario = await criar();

      expect(await repos.usuarioRepository.buscarPorId(usuario.id)).toEqual(usuario);
      expect(await repos.usuarioRepository.buscarPorMatricula(usuario.matricula)).toEqual(usuario);
      expect(await repos.usuarioRepository.buscarPorEmail(usuario.email)).toEqual(usuario);
      expect(await repos.usuarioRepository.buscarPorId(usuario.id + 1)).toBeNull();
      expect(await repos.usuarioRepository.buscarPorMatricula('9999999')).toBeNull();
      expect(await repos.usuarioRepository.buscarPorEmail('ninguem@example.com')).toBeNull();
    });

    it('lista todos, ou filtra por trecho do nome (sem diferenciar maiúsculas) e por tipo', async () => {
      const ana = await criar();
      const carla = await criar(PROFESSORA);

      expect(await repos.usuarioRepository.listar()).toEqual([ana, carla]);
      expect(await repos.usuarioRepository.listar({ nome: 'SOUZA' })).toEqual([ana]);
      expect(await repos.usuarioRepository.listar({ tipo: TipoUsuario.PROFESSOR })).toEqual([
        carla,
      ]);
      expect(
        await repos.usuarioRepository.listar({ nome: 'souza', tipo: TipoUsuario.PROFESSOR }),
      ).toEqual([]);
    });

    it('atualizar grava os novos dados', async () => {
      const usuario = await criar();
      usuario.atualizarDados({ ...dadosDeUsuario(), email: 'ana.s@example.com' });

      expect(await repos.usuarioRepository.atualizar(usuario)).toEqual(usuario);
      expect(await repos.usuarioRepository.buscarPorId(usuario.id)).toEqual(usuario);
    });

    it('remover apaga o usuário', async () => {
      const usuario = await criar();

      await repos.usuarioRepository.remover(usuario.id);

      expect(await repos.usuarioRepository.buscarPorId(usuario.id)).toBeNull();
    });
  });

  describe('EmprestimoRepository', () => {
    const HOJE = new Date('2026-12-10T10:00:00.000Z');
    const diasDepois = (data, dias) => new Date(data.getTime() + dias * 24 * 60 * 60 * 1000);

    let livro;
    let usuario;

    beforeEach(async () => {
      livro = await repos.livroRepository.criar(new Livro(dadosDeLivro()));
      usuario = await repos.usuarioRepository.criar(new Usuario(dadosDeUsuario()));
    });

    const criarOutroUsuario = () =>
      repos.usuarioRepository.criar(
        new Usuario(
          dadosDeUsuario({
            nome: 'Bruno Lima',
            matricula: '2026002',
            email: 'bruno.lima@example.com',
          }),
        ),
      );

    // Empresta como o caso de uso faz: o livro sai com um exemplar a menos, e o repository grava
    // o empréstimo e o estoque juntos.
    function emprestar({ para = usuario, de = livro } = {}) {
      de.emprestar();
      const emprestimo = new Emprestimo({
        livroId: de.id,
        usuarioId: para.id,
        dataEmprestimo: HOJE,
        dataDevolucaoPrevista: diasDepois(HOJE, 7),
      });
      return repos.emprestimoRepository.registrarEmprestimo(emprestimo, de);
    }

    function devolver(emprestimo, { de = livro, em = diasDepois(HOJE, 3) } = {}) {
      emprestimo.devolver(em);
      de.devolver();
      return repos.emprestimoRepository.registrarDevolucao(emprestimo, de);
    }

    it('registrarEmprestimo salva o empréstimo e o estoque do livro juntos', async () => {
      const emprestimo = await emprestar();

      expect(emprestimo).toBeInstanceOf(Emprestimo);
      expect(emprestimo).toEqual({
        id: expect.any(Number),
        livroId: livro.id,
        usuarioId: usuario.id,
        dataEmprestimo: HOJE,
        dataDevolucaoPrevista: diasDepois(HOJE, 7),
        dataDevolucao: null,
        status: StatusEmprestimo.ATIVO,
      });
      expect((await repos.livroRepository.buscarPorId(livro.id)).quantidadeDisponivel).toBe(2);
    });

    it('busca por id, e devolve null quando não encontra', async () => {
      const emprestimo = await emprestar();

      expect(await repos.emprestimoRepository.buscarPorId(emprestimo.id)).toEqual(emprestimo);
      expect(await repos.emprestimoRepository.buscarPorId(emprestimo.id + 1)).toBeNull();
    });

    it('lista todos, ou filtra por usuário e por livro', async () => {
      const outroUsuario = await criarOutroUsuario();
      const outroLivro = await repos.livroRepository.criar(new Livro(dadosDeLivro(DDD)));
      const primeiro = await emprestar();
      const segundo = await emprestar({ para: outroUsuario, de: outroLivro });

      expect(await repos.emprestimoRepository.listar()).toEqual([primeiro, segundo]);
      expect(await repos.emprestimoRepository.listar({ usuarioId: outroUsuario.id })).toEqual([
        segundo,
      ]);
      expect(await repos.emprestimoRepository.listar({ livroId: livro.id })).toEqual([primeiro]);
      expect(
        await repos.emprestimoRepository.listar({ usuarioId: usuario.id, livroId: outroLivro.id }),
      ).toEqual([]);
    });

    it('listarEmAbertoPorUsuario deixa de fora os devolvidos e os de outros usuários', async () => {
      const outroUsuario = await criarOutroUsuario();
      const devolvido = await emprestar();
      const emAberto = await emprestar();
      await emprestar({ para: outroUsuario });
      await devolver(devolvido);

      expect(await repos.emprestimoRepository.listarEmAbertoPorUsuario(usuario.id)).toEqual([
        emAberto,
      ]);
    });

    it('existePorLivro e existePorUsuario contam também os empréstimos devolvidos', async () => {
      expect(await repos.emprestimoRepository.existePorLivro(livro.id)).toBe(false);
      expect(await repos.emprestimoRepository.existePorUsuario(usuario.id)).toBe(false);

      await devolver(await emprestar());

      expect(await repos.emprestimoRepository.existePorLivro(livro.id)).toBe(true);
      expect(await repos.emprestimoRepository.existePorUsuario(usuario.id)).toBe(true);
    });

    it('registrarDevolucao salva a devolução e o estoque do livro juntos', async () => {
      const emprestimo = await emprestar();
      const dataDevolucao = diasDepois(HOJE, 3);

      const devolvido = await devolver(emprestimo, { em: dataDevolucao });

      expect(devolvido).toEqual({
        ...emprestimo,
        status: StatusEmprestimo.DEVOLVIDO,
        dataDevolucao,
      });
      expect(await repos.emprestimoRepository.buscarPorId(emprestimo.id)).toEqual(devolvido);
      expect((await repos.livroRepository.buscarPorId(livro.id)).quantidadeDisponivel).toBe(3);
    });
  });
});
