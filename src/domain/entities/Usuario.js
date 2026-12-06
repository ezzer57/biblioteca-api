const TipoUsuario = require('./TipoUsuario');
const { exigirTexto, exigirOpcao } = require('../validacoes');

/** Entidade Usuário: quem pega livros emprestados, aluno ou professor. */
class Usuario {
  constructor({ id = null, nome, matricula, email, tipo }) {
    exigirTexto(nome, 'nome');
    exigirTexto(matricula, 'matricula');
    exigirTexto(email, 'email');
    exigirOpcao(tipo, 'tipo', TipoUsuario);

    this.id = id;
    this.nome = nome;
    this.matricula = matricula;
    this.email = email;
    this.tipo = tipo;
  }

  /** Substitui os dados do usuário (PUT), mantendo o id. */
  atualizarDados({ nome, matricula, email, tipo }) {
    Object.assign(this, new Usuario({ id: this.id, nome, matricula, email, tipo }));
  }
}

module.exports = Usuario;
