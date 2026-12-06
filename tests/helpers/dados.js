// Dados válidos usados pelos testes. Cada chamada devolve um objeto novo, e `extras`
// sobrescreve só os campos que o teste quer mudar.

function dadosDeLivro(extras = {}) {
  return {
    titulo: 'Código Limpo',
    autor: 'Robert C. Martin',
    isbn: '9788576082675',
    categoria: 'Programação',
    quantidadeTotal: 3,
    ...extras,
  };
}

function dadosDeUsuario(extras = {}) {
  return {
    nome: 'Ana Souza',
    matricula: '2026001',
    email: 'ana.souza@example.com',
    tipo: 'ALUNO',
    ...extras,
  };
}

module.exports = { dadosDeLivro, dadosDeUsuario };
