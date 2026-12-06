const CriarUsuario = require('../../../../src/application/useCases/usuarios/CriarUsuario');
const ListarUsuarios = require('../../../../src/application/useCases/usuarios/ListarUsuarios');
const BuscarUsuario = require('../../../../src/application/useCases/usuarios/BuscarUsuario');
const AtualizarUsuario = require('../../../../src/application/useCases/usuarios/AtualizarUsuario');
const RemoverUsuario = require('../../../../src/application/useCases/usuarios/RemoverUsuario');
const Usuario = require('../../../../src/domain/entities/Usuario');
const { ConflictError, NotFoundError, ValidationError } = require('../../../../src/domain/errors');
const { dadosDeUsuario } = require('../../../helpers/dados');

// Repository falso (mock): cada método é um jest.fn, e cada teste ajusta só o que precisa.
function criarUsuarioRepositoryFalso() {
  return {
    criar: jest.fn(async (usuario) => new Usuario({ ...usuario, id: 1 })),
    buscarPorId: jest.fn().mockResolvedValue(null),
    buscarPorMatricula: jest.fn().mockResolvedValue(null),
    buscarPorEmail: jest.fn().mockResolvedValue(null),
    listar: jest.fn().mockResolvedValue([]),
    atualizar: jest.fn(async (usuario) => usuario),
    remover: jest.fn().mockResolvedValue(undefined),
  };
}

function usuarioSalvo(extras = {}) {
  return new Usuario(dadosDeUsuario({ id: 1, ...extras }));
}

// Outro usuário já cadastrado, dono da matrícula 2026002 e do e-mail do Bruno.
const outroUsuario = usuarioSalvo({
  id: 2,
  nome: 'Bruno Lima',
  matricula: '2026002',
  email: 'bruno.lima@example.com',
});

describe('Casos de uso de usuários', () => {
  let usuarioRepository;

  beforeEach(() => {
    usuarioRepository = criarUsuarioRepositoryFalso();
  });

  describe('CriarUsuario', () => {
    it('cria o usuário quando matrícula e e-mail estão livres', async () => {
      const usuario = await new CriarUsuario({ usuarioRepository }).executar(dadosDeUsuario());

      expect(usuarioRepository.buscarPorMatricula).toHaveBeenCalledWith('2026001');
      expect(usuarioRepository.buscarPorEmail).toHaveBeenCalledWith('ana.souza@example.com');
      expect(usuarioRepository.criar).toHaveBeenCalledWith(expect.any(Usuario));
      expect(usuario).toMatchObject({ id: 1, nome: 'Ana Souza' });
    });

    it('não cria usuário com matrícula repetida (RN07)', async () => {
      usuarioRepository.buscarPorMatricula.mockResolvedValue(outroUsuario);
      const entrada = dadosDeUsuario({ matricula: '2026002' });

      await expect(new CriarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        'Já existe um usuário com a matrícula 2026002',
      );
      expect(usuarioRepository.criar).not.toHaveBeenCalled();
    });

    it('não cria usuário com e-mail repetido (RN07)', async () => {
      usuarioRepository.buscarPorEmail.mockResolvedValue(outroUsuario);
      const entrada = dadosDeUsuario({ email: 'bruno.lima@example.com' });

      await expect(new CriarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        ConflictError,
      );
      expect(usuarioRepository.criar).not.toHaveBeenCalled();
    });

    it('com dados inválidos, falha antes de consultar o repository', async () => {
      const entrada = dadosDeUsuario({ tipo: 'VISITANTE' });

      await expect(new CriarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        ValidationError,
      );
      expect(usuarioRepository.buscarPorMatricula).not.toHaveBeenCalled();
    });
  });

  describe('ListarUsuarios', () => {
    it('repassa os filtros ao repository', async () => {
      const usuarios = [usuarioSalvo()];
      usuarioRepository.listar.mockResolvedValue(usuarios);

      const resultado = await new ListarUsuarios({ usuarioRepository }).executar({
        tipo: 'ALUNO',
      });

      expect(usuarioRepository.listar).toHaveBeenCalledWith({ nome: undefined, tipo: 'ALUNO' });
      expect(resultado).toBe(usuarios);
    });

    it('sem filtros, lista todos', async () => {
      await new ListarUsuarios({ usuarioRepository }).executar();

      expect(usuarioRepository.listar).toHaveBeenCalledWith({ nome: undefined, tipo: undefined });
    });
  });

  describe('BuscarUsuario', () => {
    it('devolve o usuário encontrado', async () => {
      const salvo = usuarioSalvo();
      usuarioRepository.buscarPorId.mockResolvedValue(salvo);

      await expect(new BuscarUsuario({ usuarioRepository }).executar({ id: 1 })).resolves.toBe(
        salvo,
      );
    });

    it('lança NotFoundError quando o usuário não existe', async () => {
      await expect(new BuscarUsuario({ usuarioRepository }).executar({ id: 9 })).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('AtualizarUsuario', () => {
    beforeEach(() => {
      usuarioRepository.buscarPorId.mockResolvedValue(usuarioSalvo());
    });

    it('substitui os dados e grava', async () => {
      const entrada = { id: 1, ...dadosDeUsuario({ nome: 'Ana Souza Lima', tipo: 'PROFESSOR' }) };

      const usuario = await new AtualizarUsuario({ usuarioRepository }).executar(entrada);

      expect(usuarioRepository.atualizar).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, nome: 'Ana Souza Lima', tipo: 'PROFESSOR' }),
      );
      expect(usuario.tipo).toBe('PROFESSOR');
    });

    it('mantendo a própria matrícula e o próprio e-mail, não acusa conflito', async () => {
      usuarioRepository.buscarPorMatricula.mockResolvedValue(usuarioSalvo());
      usuarioRepository.buscarPorEmail.mockResolvedValue(usuarioSalvo());

      await new AtualizarUsuario({ usuarioRepository }).executar({ id: 1, ...dadosDeUsuario() });

      expect(usuarioRepository.atualizar).toHaveBeenCalled();
    });

    it('não aceita a matrícula de outro usuário (RN07)', async () => {
      usuarioRepository.buscarPorMatricula.mockResolvedValue(outroUsuario);
      const entrada = { id: 1, ...dadosDeUsuario({ matricula: '2026002' }) };

      await expect(new AtualizarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        ConflictError,
      );
      expect(usuarioRepository.atualizar).not.toHaveBeenCalled();
    });

    it('não aceita o e-mail de outro usuário (RN07)', async () => {
      usuarioRepository.buscarPorEmail.mockResolvedValue(outroUsuario);
      const entrada = { id: 1, ...dadosDeUsuario({ email: 'bruno.lima@example.com' }) };

      await expect(new AtualizarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        'Já existe um usuário com o e-mail bruno.lima@example.com',
      );
      expect(usuarioRepository.atualizar).not.toHaveBeenCalled();
    });

    it('lança NotFoundError quando o usuário não existe', async () => {
      usuarioRepository.buscarPorId.mockResolvedValue(null);
      const entrada = { id: 9, ...dadosDeUsuario() };

      await expect(new AtualizarUsuario({ usuarioRepository }).executar(entrada)).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('RemoverUsuario', () => {
    let emprestimoRepository;

    beforeEach(() => {
      emprestimoRepository = { existePorUsuario: jest.fn().mockResolvedValue(false) };
    });

    it('remove o usuário sem empréstimos', async () => {
      usuarioRepository.buscarPorId.mockResolvedValue(usuarioSalvo());

      await new RemoverUsuario({ usuarioRepository, emprestimoRepository }).executar({ id: 1 });

      expect(emprestimoRepository.existePorUsuario).toHaveBeenCalledWith(1);
      expect(usuarioRepository.remover).toHaveBeenCalledWith(1);
    });

    it('lança NotFoundError quando o usuário não existe', async () => {
      const removerUsuario = new RemoverUsuario({ usuarioRepository, emprestimoRepository });

      await expect(removerUsuario.executar({ id: 9 })).rejects.toThrow(NotFoundError);
      expect(usuarioRepository.remover).not.toHaveBeenCalled();
    });

    it('não remove usuário com empréstimos registrados (RN08)', async () => {
      usuarioRepository.buscarPorId.mockResolvedValue(usuarioSalvo());
      emprestimoRepository.existePorUsuario.mockResolvedValue(true);
      const removerUsuario = new RemoverUsuario({ usuarioRepository, emprestimoRepository });

      await expect(removerUsuario.executar({ id: 1 })).rejects.toThrow(ConflictError);
      expect(usuarioRepository.remover).not.toHaveBeenCalled();
    });
  });
});
