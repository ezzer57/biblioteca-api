const Livro = require('../../../../src/domain/entities/Livro');
const { BusinessRuleError, ValidationError } = require('../../../../src/domain/errors');
const { dadosDeLivro } = require('../../../helpers/dados');

describe('Livro', () => {
  describe('criação', () => {
    it('começa com todos os exemplares disponíveis e sem id', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 3 }));

      expect(livro.id).toBeNull();
      expect(livro.quantidadeDisponivel).toBe(3);
      expect(livro.quantidadeEmprestada).toBe(0);
    });

    it.each([
      ['título vazio', { titulo: '   ' }],
      ['autor ausente', { autor: undefined }],
      ['quantidade total zero', { quantidadeTotal: 0 }],
      ['quantidade total fracionária', { quantidadeTotal: 1.5 }],
      ['disponível maior que o total', { quantidadeTotal: 2, quantidadeDisponivel: 3 }],
    ])('rejeita %s', (_caso, extras) => {
      expect(() => new Livro(dadosDeLivro(extras))).toThrow(ValidationError);
    });
  });

  describe('emprestar e devolver (RN04 e RN05)', () => {
    it('emprestar retira um exemplar do estoque', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 2 }));

      livro.emprestar();

      expect(livro.quantidadeDisponivel).toBe(1);
      expect(livro.quantidadeEmprestada).toBe(1);
      expect(livro.temExemplarDisponivel()).toBe(true);
    });

    it('não empresta sem exemplar disponível', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 1, quantidadeDisponivel: 0 }));

      expect(livro.temExemplarDisponivel()).toBe(false);
      expect(() => livro.emprestar()).toThrow(BusinessRuleError);
      expect(livro.quantidadeDisponivel).toBe(0);
    });

    it('devolver repõe um exemplar no estoque', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 2, quantidadeDisponivel: 1 }));

      livro.devolver();

      expect(livro.quantidadeDisponivel).toBe(2);
    });

    it('não devolve quando nenhum exemplar está emprestado', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 2 }));

      expect(() => livro.devolver()).toThrow(BusinessRuleError);
      expect(livro.quantidadeDisponivel).toBe(2);
    });
  });

  describe('atualizarDados', () => {
    it('substitui os dados, mantém o id e recalcula os disponíveis', () => {
      // 3 exemplares, 2 emprestados
      const livro = new Livro(dadosDeLivro({ id: 7, quantidadeTotal: 3, quantidadeDisponivel: 1 }));

      livro.atualizarDados(dadosDeLivro({ titulo: 'Código Limpo (2ª ed.)', quantidadeTotal: 5 }));

      expect(livro).toMatchObject({
        id: 7,
        titulo: 'Código Limpo (2ª ed.)',
        quantidadeTotal: 5,
        quantidadeDisponivel: 3,
      });
    });

    it('aceita total igual aos emprestados, deixando nenhum disponível', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 3, quantidadeDisponivel: 1 }));

      livro.atualizarDados(dadosDeLivro({ quantidadeTotal: 2 }));

      expect(livro.quantidadeDisponivel).toBe(0);
    });

    it('não deixa o total ficar menor que os exemplares emprestados', () => {
      const livro = new Livro(dadosDeLivro({ quantidadeTotal: 3, quantidadeDisponivel: 1 }));

      expect(() => livro.atualizarDados(dadosDeLivro({ quantidadeTotal: 1 }))).toThrow(
        BusinessRuleError,
      );
      expect(livro.quantidadeTotal).toBe(3);
    });

    it('com dados inválidos, lança erro e não altera o livro', () => {
      const livro = new Livro(dadosDeLivro());

      expect(() => livro.atualizarDados(dadosDeLivro({ titulo: '' }))).toThrow(ValidationError);
      expect(livro.titulo).toBe('Código Limpo');
    });
  });
});
