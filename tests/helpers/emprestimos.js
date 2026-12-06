const Emprestimo = require('../../src/domain/entities/Emprestimo');

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

/**
 * Registra um empréstimo direto pelos repositories, já que o endpoint de empréstimos só chega
 * na Fase 2. Serve para testar regras que dependem de empréstimos existentes, como a RN08.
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
