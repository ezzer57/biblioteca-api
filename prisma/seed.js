// Popula o banco com dados de exemplo (npm run db:seed): livros, usuários e empréstimos que
// deixam as regras de negócio prontas para demonstrar (veja o roteiro no README).
//
// Tudo passa pelo domínio, como na API: as entidades validam os dados, os repositories com
// Prisma gravam, e os empréstimos são feitos pelos mesmos casos de uso das rotas.
//
// Pode rodar mais de uma vez: livros e usuários que já existem (mesmo ISBN ou matrícula) são
// mantidos, e os empréstimos de exemplo só são criados se o banco ainda não tiver nenhum.
require('dotenv').config({ quiet: true });

const Database = require('../src/infrastructure/database/Database');
const { criarRepositoriesPrisma } = require('../src/container');
const Livro = require('../src/domain/entities/Livro');
const Usuario = require('../src/domain/entities/Usuario');
const TipoUsuario = require('../src/domain/entities/TipoUsuario');
const StatusEmprestimo = require('../src/domain/entities/StatusEmprestimo');
const CriadorEmprestimoAluno = require('../src/domain/factories/CriadorEmprestimoAluno');
const CriadorEmprestimoProfessor = require('../src/domain/factories/CriadorEmprestimoProfessor');
const RealizarEmprestimo = require('../src/application/useCases/emprestimos/RealizarEmprestimo');
const DevolverEmprestimo = require('../src/application/useCases/emprestimos/DevolverEmprestimo');
const ListarEmprestimos = require('../src/application/useCases/emprestimos/ListarEmprestimos');
const { somarDias } = require('../src/domain/datas');

const livros = [
  {
    titulo: 'Código Limpo',
    autor: 'Robert C. Martin',
    isbn: '9788576082675',
    categoria: 'Programação',
    quantidadeTotal: 3,
  },
  {
    titulo: 'Arquitetura Limpa',
    autor: 'Robert C. Martin',
    isbn: '9788550804606',
    categoria: 'Programação',
    quantidadeTotal: 2,
  },
  {
    titulo: 'Padrões de Projeto',
    autor: 'Erich Gamma, Richard Helm, Ralph Johnson e John Vlissides',
    isbn: '9788573076103',
    categoria: 'Programação',
    quantidadeTotal: 1,
  },
  {
    titulo: 'Domain-Driven Design',
    autor: 'Eric Evans',
    isbn: '9780321125217',
    categoria: 'Arquitetura de software',
    quantidadeTotal: 2,
  },
];

const usuarios = [
  {
    nome: 'Ana Souza',
    matricula: '2026001',
    email: 'ana.souza@example.com',
    tipo: TipoUsuario.ALUNO,
  },
  {
    nome: 'Bruno Lima',
    matricula: '2026002',
    email: 'bruno.lima@example.com',
    tipo: TipoUsuario.ALUNO,
  },
  {
    nome: 'Carla Mendes',
    matricula: 'P1001',
    email: 'carla.mendes@example.com',
    tipo: TipoUsuario.PROFESSOR,
  },
];

const [codigoLimpo, arquiteturaLimpa, padroesDeProjeto, domainDrivenDesign] = livros;
const [ana, bruno, carla] = usuarios;

async function cadastrarLivrosEUsuarios({ livroRepository, usuarioRepository }) {
  for (const dados of livros) {
    if (!(await livroRepository.buscarPorIsbn(dados.isbn))) {
      await livroRepository.criar(new Livro(dados));
    }
  }

  for (const dados of usuarios) {
    if (!(await usuarioRepository.buscarPorMatricula(dados.matricula))) {
      await usuarioRepository.criar(new Usuario(dados));
    }
  }
}

/**
 * Empréstimos de exemplo, feitos em ordem cronológica pelos casos de uso da API. O relógio do
 * seed (o `dateProvider` que os casos de uso recebem) volta alguns dias antes de cada operação.
 * Assim o banco já começa com um empréstimo devolvido, um atrasado e dois no prazo, sem
 * esperar os dias passarem. Como tudo passa pelas regras, um cenário impossível daria erro aqui.
 */
async function registrarEmprestimos(repositories) {
  const { livroRepository, usuarioRepository } = repositories;
  const agora = new Date();
  const relogio = { dia: agora, hoje: () => relogio.dia };
  const voltarDias = (dias) => {
    relogio.dia = somarDias(agora, -dias);
  };

  const realizarEmprestimo = new RealizarEmprestimo({
    ...repositories,
    criadores: {
      [TipoUsuario.ALUNO]: new CriadorEmprestimoAluno(),
      [TipoUsuario.PROFESSOR]: new CriadorEmprestimoProfessor(),
    },
    dateProvider: relogio,
  });
  const devolverEmprestimo = new DevolverEmprestimo({ ...repositories, dateProvider: relogio });

  async function emprestar(usuario, livro) {
    const { id: usuarioId } = await usuarioRepository.buscarPorMatricula(usuario.matricula);
    const { id: livroId } = await livroRepository.buscarPorIsbn(livro.isbn);
    return realizarEmprestimo.executar({ usuarioId, livroId });
  }

  // RN06: Ana pegou "Arquitetura Limpa" há 20 dias e devolveu no prazo, há 15.
  voltarDias(20);
  const devolvido = await emprestar(ana, arquiteturaLimpa);
  voltarDias(15);
  await devolverEmprestimo.executar({ id: devolvido.id });

  // RN03 e RN05: Bruno pegou o único exemplar de "Padrões de Projeto" há 10 dias. O prazo de
  // aluno (7 dias) venceu há 3, então ele não pode pegar outro livro e o livro fica sem exemplar.
  voltarDias(10);
  await emprestar(bruno, padroesDeProjeto);

  // RN02: Ana, aluna, tem 7 dias de prazo; Carla, professora, tem 14.
  voltarDias(2);
  await emprestar(ana, codigoLimpo);
  voltarDias(1);
  await emprestar(carla, domainDrivenDesign);
}

/** Lista os empréstimos com o status de hoje, calculado como a API faz (ATRASADO não é gravado). */
async function mostrarEmprestimos({ livroRepository, usuarioRepository, emprestimoRepository }) {
  const listarEmprestimos = new ListarEmprestimos({
    emprestimoRepository,
    dateProvider: { hoje: () => new Date() },
  });
  const formatar = (data) => data.toLocaleDateString('pt-BR');

  for (const emprestimo of await listarEmprestimos.executar()) {
    const usuario = await usuarioRepository.buscarPorId(emprestimo.usuarioId);
    const livro = await livroRepository.buscarPorId(emprestimo.livroId);
    const data =
      emprestimo.status === StatusEmprestimo.DEVOLVIDO
        ? `devolvido em ${formatar(emprestimo.dataDevolucao)}`
        : `devolução prevista em ${formatar(emprestimo.dataDevolucaoPrevista)}`;
    console.log(
      `  #${emprestimo.id} ${emprestimo.status.padEnd(9)} ${usuario.nome} (usuário ${usuario.id}), ` +
        `"${livro.titulo}" (livro ${livro.id}), ${data}`,
    );
  }
}

async function main() {
  const repositories = criarRepositoriesPrisma();
  const { livroRepository, usuarioRepository, emprestimoRepository } = repositories;

  await cadastrarLivrosEUsuarios(repositories);

  const jaTinhaEmprestimos = (await emprestimoRepository.listar()).length > 0;
  if (!jaTinhaEmprestimos) {
    await registrarEmprestimos(repositories);
  }

  const [totalLivros, totalUsuarios, totalEmprestimos] = await Promise.all([
    livroRepository.listar().then((lista) => lista.length),
    usuarioRepository.listar().then((lista) => lista.length),
    emprestimoRepository.listar().then((lista) => lista.length),
  ]);
  console.log(
    `Seed concluído: ${totalLivros} livros, ${totalUsuarios} usuários e ` +
      `${totalEmprestimos} empréstimos no banco.`,
  );
  if (jaTinhaEmprestimos) {
    console.log(
      'O banco já tinha empréstimos, então os de exemplo não foram criados de novo. ' +
        'Para voltar aos dados de exemplo, pare a API, apague o prisma/dev.db e rode o seed de novo.',
    );
  }
  console.log('Empréstimos:');
  await mostrarEmprestimos(repositories);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => Database.desconectar());
