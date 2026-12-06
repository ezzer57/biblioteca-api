const CriarLivro = require('../../../../src/application/useCases/livros/CriarLivro');
const ListarLivros = require('../../../../src/application/useCases/livros/ListarLivros');
const BuscarLivro = require('../../../../src/application/useCases/livros/BuscarLivro');
const AtualizarLivro = require('../../../../src/application/useCases/livros/AtualizarLivro');
const RemoverLivro = require('../../../../src/application/useCases/livros/RemoverLivro');
const Livro = require('../../../../src/domain/entities/Livro');
const {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
  ValidationError,
} = require('../../../../src/domain/errors');
const { dadosDeLivro } = require('../../../helpers/dados');

// Os casos de uso recebem os repositories pelo construtor, então os testes entregam versões
// falsas: cada método é um jest.fn (mock), e cada teste ajusta só o que precisa.
function criarLivroRepositoryFalso() {
  return {
    criar: jest.fn(async (livro) => new Livro({ ...livro, id: 1 })),
    buscarPorId: jest.fn().mockResolvedValue(null),
    buscarPorIsbn: jest.fn().mockResolvedValue(null),
    listar: jest.fn().mockResolvedValue([]),
    atualizar: jest.fn(async (livro) => livro),
    remover: jest.fn().mockResolvedValue(undefined),
  };
}

function livroSalvo(extras = {}) {
  return new Livro(dadosDeLivro({ id: 1, ...extras }));
}

describe('Casos de uso de livros', () => {
  let livroRepository;

  beforeEach(() => {
    livroRepository = criarLivroRepositoryFalso();
  });

  describe('CriarLivro', () => {
    it('cria o livro quando o ISBN está livre', async () => {
      const livro = await new CriarLivro({ livroRepository }).executar(dadosDeLivro());

      expect(livroRepository.buscarPorIsbn).toHaveBeenCalledWith('9788576082675');
      expect(livroRepository.criar).toHaveBeenCalledWith(expect.any(Livro));
      expect(livro).toMatchObject({ id: 1, quantidadeTotal: 3, quantidadeDisponivel: 3 });
    });

    it('não cria livro com ISBN repetido (RN07)', async () => {
      livroRepository.buscarPorIsbn.mockResolvedValue(livroSalvo());

      await expect(new CriarLivro({ livroRepository }).executar(dadosDeLivro())).rejects.toThrow(
        ConflictError,
      );
      expect(livroRepository.criar).not.toHaveBeenCalled();
    });

    it('com dados inválidos, falha antes de consultar o repository', async () => {
      const entrada = dadosDeLivro({ quantidadeTotal: 0 });

      await expect(new CriarLivro({ livroRepository }).executar(entrada)).rejects.toThrow(
        ValidationError,
      );
      expect(livroRepository.buscarPorIsbn).not.toHaveBeenCalled();
    });
  });

  describe('ListarLivros', () => {
    it('repassa os filtros ao repository', async () => {
      const livros = [livroSalvo()];
      livroRepository.listar.mockResolvedValue(livros);

      const resultado = await new ListarLivros({ livroRepository }).executar({ titulo: 'limpo' });

      expect(livroRepository.listar).toHaveBeenCalledWith({
        titulo: 'limpo',
        autor: undefined,
        categoria: undefined,
      });
      expect(resultado).toBe(livros);
    });

    it('sem filtros, lista todos', async () => {
      await new ListarLivros({ livroRepository }).executar();

      expect(livroRepository.listar).toHaveBeenCalledWith({
        titulo: undefined,
        autor: undefined,
        categoria: undefined,
      });
    });
  });

  describe('BuscarLivro', () => {
    it('devolve o livro encontrado', async () => {
      const salvo = livroSalvo();
      livroRepository.buscarPorId.mockResolvedValue(salvo);

      await expect(new BuscarLivro({ livroRepository }).executar({ id: 1 })).resolves.toBe(salvo);
      expect(livroRepository.buscarPorId).toHaveBeenCalledWith(1);
    });

    it('lança NotFoundError quando o livro não existe', async () => {
      await expect(new BuscarLivro({ livroRepository }).executar({ id: 9 })).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('AtualizarLivro', () => {
    it('substitui os dados e grava, recalculando os disponíveis', async () => {
      // 3 exemplares, 1 emprestado
      livroRepository.buscarPorId.mockResolvedValue(
        livroSalvo({ quantidadeTotal: 3, quantidadeDisponivel: 2 }),
      );
      const entrada = { id: 1, ...dadosDeLivro({ autor: 'Uncle Bob', quantidadeTotal: 4 }) };

      const livro = await new AtualizarLivro({ livroRepository }).executar(entrada);

      expect(livroRepository.atualizar).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, autor: 'Uncle Bob', quantidadeDisponivel: 3 }),
      );
      expect(livro.quantidadeTotal).toBe(4);
    });

    it('mantendo o mesmo ISBN, não procura conflito', async () => {
      livroRepository.buscarPorId.mockResolvedValue(livroSalvo());

      await new AtualizarLivro({ livroRepository }).executar({ id: 1, ...dadosDeLivro() });

      expect(livroRepository.buscarPorIsbn).not.toHaveBeenCalled();
      expect(livroRepository.atualizar).toHaveBeenCalled();
    });

    it('lança NotFoundError quando o livro não existe', async () => {
      const entrada = { id: 9, ...dadosDeLivro() };

      await expect(new AtualizarLivro({ livroRepository }).executar(entrada)).rejects.toThrow(
        NotFoundError,
      );
    });

    it('não aceita o ISBN de outro livro (RN07)', async () => {
      livroRepository.buscarPorId.mockResolvedValue(livroSalvo());
      livroRepository.buscarPorIsbn.mockResolvedValue(livroSalvo({ id: 2, isbn: '9788550804606' }));
      const entrada = { id: 1, ...dadosDeLivro({ isbn: '9788550804606' }) };

      await expect(new AtualizarLivro({ livroRepository }).executar(entrada)).rejects.toThrow(
        ConflictError,
      );
      expect(livroRepository.atualizar).not.toHaveBeenCalled();
    });

    it('não deixa o total ficar menor que os exemplares emprestados', async () => {
      // 3 exemplares, todos emprestados
      livroRepository.buscarPorId.mockResolvedValue(
        livroSalvo({ quantidadeTotal: 3, quantidadeDisponivel: 0 }),
      );
      const entrada = { id: 1, ...dadosDeLivro({ quantidadeTotal: 2 }) };

      await expect(new AtualizarLivro({ livroRepository }).executar(entrada)).rejects.toThrow(
        BusinessRuleError,
      );
      expect(livroRepository.atualizar).not.toHaveBeenCalled();
    });
  });

  describe('RemoverLivro', () => {
    let emprestimoRepository;

    beforeEach(() => {
      emprestimoRepository = { existePorLivro: jest.fn().mockResolvedValue(false) };
    });

    it('remove o livro sem empréstimos', async () => {
      livroRepository.buscarPorId.mockResolvedValue(livroSalvo());

      await new RemoverLivro({ livroRepository, emprestimoRepository }).executar({ id: 1 });

      expect(emprestimoRepository.existePorLivro).toHaveBeenCalledWith(1);
      expect(livroRepository.remover).toHaveBeenCalledWith(1);
    });

    it('lança NotFoundError quando o livro não existe', async () => {
      const removerLivro = new RemoverLivro({ livroRepository, emprestimoRepository });

      await expect(removerLivro.executar({ id: 9 })).rejects.toThrow(NotFoundError);
      expect(livroRepository.remover).not.toHaveBeenCalled();
    });

    it('não remove livro com empréstimos registrados (RN08)', async () => {
      livroRepository.buscarPorId.mockResolvedValue(livroSalvo());
      emprestimoRepository.existePorLivro.mockResolvedValue(true);
      const removerLivro = new RemoverLivro({ livroRepository, emprestimoRepository });

      await expect(removerLivro.executar({ id: 1 })).rejects.toThrow(ConflictError);
      expect(livroRepository.remover).not.toHaveBeenCalled();
    });
  });
});
