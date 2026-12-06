/**
 * Controller de usuários: traduz HTTP em chamadas aos casos de uso, sem regra de negócio.
 * Segue o mesmo formato do LivroController (veja a explicação lá).
 */
class UsuarioController {
  constructor({ criarUsuario, listarUsuarios, buscarUsuario, atualizarUsuario, removerUsuario }) {
    this.criarUsuario = criarUsuario;
    this.listarUsuarios = listarUsuarios;
    this.buscarUsuario = buscarUsuario;
    this.atualizarUsuario = atualizarUsuario;
    this.removerUsuario = removerUsuario;
  }

  listar = async (req, res) => {
    const usuarios = await this.listarUsuarios.executar(req.validado.query);
    res.status(200).json(usuarios);
  };

  buscar = async (req, res) => {
    const usuario = await this.buscarUsuario.executar(req.validado.params);
    res.status(200).json(usuario);
  };

  criar = async (req, res) => {
    const usuario = await this.criarUsuario.executar(req.validado.body);
    res.status(201).location(`/usuarios/${usuario.id}`).json(usuario);
  };

  atualizar = async (req, res) => {
    const usuario = await this.atualizarUsuario.executar({
      ...req.validado.body,
      id: req.validado.params.id,
    });
    res.status(200).json(usuario);
  };

  remover = async (req, res) => {
    await this.removerUsuario.executar(req.validado.params);
    res.status(204).end();
  };
}

module.exports = UsuarioController;
