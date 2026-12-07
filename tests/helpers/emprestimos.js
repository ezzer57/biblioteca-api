const Emprestimo = require('../../src/domain/entities/Emprestimo');

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

/**
 * Registra um empréstimo direto pelos repositories, sem passar pela API. Os testes de livros e
 * usuários montam assim o cenário de regras como a RN08, sem depender das regras e do relógio
 * dos empréstimos, que têm testes próprios em tests/integration/emprestimos.test.js.
 */
async function registrarEmprestimo(repositories, { livroId, usuarioId }) {
  const livro = await repositories.livroRepository.buscarPorId(livroId);
  livro.emprestar();

  const hoje = new Date();
  const emprestimo = new Emprestimo({
    livroId,
    usuarioId,
    dataEmprestimo: hoje,
    dataDevolucaoPrevista: new Date(hoje.getTime() + SETE_DIAS),
  });
  return repositories.emprestimoRepository.registrarEmprestimo(emprestimo, livro);
}

module.exports = { registrarEmprestimo };
