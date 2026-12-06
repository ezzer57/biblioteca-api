// Popula o banco com dados de exemplo (npm run db:seed).
// Pode rodar mais de uma vez: registros que já existem (mesmo ISBN ou matrícula) são mantidos.
require('dotenv').config({ quiet: true });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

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
  { nome: 'Ana Souza', matricula: '2026001', email: 'ana.souza@example.com', tipo: 'ALUNO' },
  { nome: 'Bruno Lima', matricula: '2026002', email: 'bruno.lima@example.com', tipo: 'ALUNO' },
  {
    nome: 'Carla Mendes',
    matricula: 'P1001',
    email: 'carla.mendes@example.com',
    tipo: 'PROFESSOR',
  },
];

async function main() {
  for (const livro of livros) {
    await prisma.livro.upsert({
      where: { isbn: livro.isbn },
      update: {},
      create: { ...livro, quantidadeDisponivel: livro.quantidadeTotal },
    });
  }

  for (const usuario of usuarios) {
    await prisma.usuario.upsert({
      where: { matricula: usuario.matricula },
      update: {},
      create: usuario,
    });
  }

  const [totalLivros, totalUsuarios] = await Promise.all([
    prisma.livro.count(),
    prisma.usuario.count(),
  ]);
  console.log(`Seed concluído: ${totalLivros} livros e ${totalUsuarios} usuários no banco.`);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
