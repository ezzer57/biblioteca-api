const { BusinessRuleError, ValidationError } = require('../errors');
const { exigirTexto, exigirInteiro } = require('../validacoes');

/**
 * Entidade Livro. Controla o próprio estoque de exemplares: como é quem tem essa informação,
 * é quem aplica as regras sobre ela (GRASP Information Expert).
 */
class Livro {
  constructor({
    id = null,
    titulo,
    autor,
    isbn,
    categoria,
    quantidadeTotal,
    quantidadeDisponivel = quantidadeTotal,
  }) {
    exigirTexto(titulo, 'titulo');
    exigirTexto(autor, 'autor');
    exigirTexto(isbn, 'isbn');
    exigirTexto(categoria, 'categoria');
    exigirInteiro(quantidadeTotal, 'quantidadeTotal', 1);
    exigirInteiro(quantidadeDisponivel, 'quantidadeDisponivel', 0);
    if (quantidadeDisponivel > quantidadeTotal) {
      throw new ValidationError(
        'A quantidade disponível não pode ser maior que a quantidade total',
      );
    }

    this.id = id;
    this.titulo = titulo;
    this.autor = autor;
    this.isbn = isbn;
    this.categoria = categoria;
    this.quantidadeTotal = quantidadeTotal;
    this.quantidadeDisponivel = quantidadeDisponivel;
  }

  /** Exemplares que estão com usuários neste momento. */
  get quantidadeEmprestada() {
    return this.quantidadeTotal - this.quantidadeDisponivel;
  }

  temExemplarDisponivel() {
    return this.quantidadeDisponivel > 0;
  }

  /** RN04 e RN05: retira um exemplar do estoque, se houver. */
  emprestar() {
    if (!this.temExemplarDisponivel()) {
      throw new BusinessRuleError(`O livro "${this.titulo}" não tem exemplares disponíveis`);
    }
    this.quantidadeDisponivel -= 1;
  }

  /** RN04: devolve um exemplar ao estoque. */
  devolver() {
    if (this.quantidadeEmprestada === 0) {
      throw new BusinessRuleError(`Nenhum exemplar de "${this.titulo}" está emprestado`);
    }
    this.quantidadeDisponivel += 1;
  }

  /**
   * Substitui os dados do livro (PUT). A quantidade total não pode ficar menor que a de
   * exemplares emprestados, e a disponível é recalculada a partir dela.
   */
  atualizarDados({ titulo, autor, isbn, categoria, quantidadeTotal }) {
    const emprestados = this.quantidadeEmprestada;
    if (quantidadeTotal < emprestados) {
      throw new BusinessRuleError(
        `A quantidade total não pode ser menor que os ${emprestados} exemplares emprestados`,
      );
    }

    const atualizado = new Livro({
      id: this.id,
      titulo,
      autor,
      isbn,
      categoria,
      quantidadeTotal,
      quantidadeDisponivel: quantidadeTotal - emprestados,
    });
    Object.assign(this, atualizado);
  }
}

module.exports = Livro;
