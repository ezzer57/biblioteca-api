/**
 * Controller de empréstimos: traduz HTTP em chamadas aos casos de uso, sem regra de negócio.
 * Segue o mesmo formato do LivroController (veja a explicação lá).
 */
class EmprestimoController {
  constructor({ realizarEmprestimo, devolverEmprestimo, listarEmprestimos, buscarEmprestimo }) {
    this.realizarEmprestimo = realizarEmprestimo;
    this.devolverEmprestimo = devolverEmprestimo;
    this.listarEmprestimos = listarEmprestimos;
    this.buscarEmprestimo = buscarEmprestimo;
  }

  listar = async (req, res) => {
    const emprestimos = await this.listarEmprestimos.executar(req.validado.query);
    res.status(200).json(emprestimos);
  };

  buscar = async (req, res) => {
    const emprestimo = await this.buscarEmprestimo.executar(req.validado.params);
    res.status(200).json(emprestimo);
  };

  realizar = async (req, res) => {
    const emprestimo = await this.realizarEmprestimo.executar(req.validado.body);
    res.status(201).location(`/emprestimos/${emprestimo.id}`).json(emprestimo);
  };

  devolver = async (req, res) => {
    const emprestimo = await this.devolverEmprestimo.executar(req.validado.params);
    res.status(200).json(emprestimo);
  };
}

module.exports = EmprestimoController;
