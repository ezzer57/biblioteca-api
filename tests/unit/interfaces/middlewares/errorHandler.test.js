const { errorHandler } = require('../../../../src/interfaces/middlewares/errorHandler');
const {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
  ValidationError,
} = require('../../../../src/domain/errors');

/** Resposta falsa do Express: registra status e corpo para o teste conferir. */
function criarRespostaFalsa() {
  const res = { headersSent: false };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('errorHandler', () => {
  it.each([
    [
      new ValidationError('Dados inválidos', [{ campo: 'isbn', mensagem: 'Campo obrigatório' }]),
      400,
    ],
    [new NotFoundError('Livro 9 não encontrado'), 404],
    [new ConflictError('ISBN repetido'), 409],
    [new BusinessRuleError('Sem exemplares disponíveis'), 422],
  ])('traduz %p no status %i', (erro, status) => {
    const res = criarRespostaFalsa();

    errorHandler(erro, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith({
      erro: erro.name,
      mensagem: erro.message,
      detalhes: erro.detalhes ?? [],
    });
  });

  it('erro inesperado vira 500 com mensagem genérica, sem expor o erro original', () => {
    const res = criarRespostaFalsa();

    errorHandler(new Error('senha do banco: 1234'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      erro: 'InternalServerError',
      mensagem: 'Erro interno do servidor',
      detalhes: [],
    });
  });

  it('fora dos testes, registra o erro inesperado no log', () => {
    const ambienteOriginal = process.env.NODE_ENV;
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.NODE_ENV = 'production';

    try {
      const erro = new Error('falha inesperada');
      errorHandler(erro, {}, criarRespostaFalsa(), jest.fn());

      expect(log).toHaveBeenCalledWith(erro);
    } finally {
      process.env.NODE_ENV = ambienteOriginal;
      log.mockRestore();
    }
  });

  it('se a resposta já começou a ser enviada, repassa o erro ao Express', () => {
    const res = criarRespostaFalsa();
    res.headersSent = true;
    const next = jest.fn();
    const erro = new Error('falha no meio da resposta');

    errorHandler(erro, {}, res, next);

    expect(next).toHaveBeenCalledWith(erro);
    expect(res.status).not.toHaveBeenCalled();
  });
});
