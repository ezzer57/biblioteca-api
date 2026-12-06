/**
 * Controller de livros: traduz HTTP em chamadas aos casos de uso, sem regra de negócio.
 * Lê os dados já validados pelo middleware (`req.validado`), chama o caso de uso e escolhe o
 * status da resposta. Os erros seguem para o errorHandler: o Express 5 repassa sozinho a
 * rejeição de um handler async.
 *
 * Os métodos são arrow functions para o `this` continuar sendo o controller quando o Express
 * os chama, já que as rotas recebem o método solto (`livroController.listar`).
 */
class LivroController {
  constructor({ criarLivro, listarLivros, buscarLivro, atualizarLivro, removerLivro }) {
    this.criarLivro = criarLivro;
    this.listarLivros = listarLivros;
    this.buscarLivro = buscarLivro;
    this.atualizarLivro = atualizarLivro;
    this.removerLivro = removerLivro;
  }

  listar = async (req, res) => {
    const livros = await this.listarLivros.executar(req.validado.query);
    res.status(200).json(livros);
  };

  buscar = async (req, res) => {
    const livro = await this.buscarLivro.executar(req.validado.params);
    res.status(200).json(livro);
  };

  criar = async (req, res) => {
    const livro = await this.criarLivro.executar(req.validado.body);
    res.status(201).location(`/livros/${livro.id}`).json(livro);
  };

  atualizar = async (req, res) => {
    const livro = await this.atualizarLivro.executar({
      ...req.validado.body,
      id: req.validado.params.id,
    });
    res.status(200).json(livro);
  };

  remover = async (req, res) => {
    await this.removerLivro.executar(req.validado.params);
    res.status(204).end();
  };
}

module.exports = LivroController;
