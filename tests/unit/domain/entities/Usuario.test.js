const Usuario = require('../../../../src/domain/entities/Usuario');
const { ValidationError } = require('../../../../src/domain/errors');
const { dadosDeUsuario } = require('../../../helpers/dados');

describe('Usuario', () => {
  it('cria o usuário com os dados informados e sem id', () => {
    const usuario = new Usuario(dadosDeUsuario());

    expect(usuario).toMatchObject({ id: null, ...dadosDeUsuario() });
  });

  it.each([
    ['nome vazio', { nome: '' }],
    ['matrícula ausente', { matricula: undefined }],
    ['e-mail que não é texto', { email: 42 }],
    ['tipo desconhecido', { tipo: 'VISITANTE' }],
  ])('rejeita %s', (_caso, extras) => {
    expect(() => new Usuario(dadosDeUsuario(extras))).toThrow(ValidationError);
  });

  describe('atualizarDados', () => {
    it('substitui os dados e mantém o id', () => {
      const usuario = new Usuario(dadosDeUsuario({ id: 3 }));

      usuario.atualizarDados(dadosDeUsuario({ nome: 'Ana Souza Lima', tipo: 'PROFESSOR' }));

      expect(usuario).toMatchObject({ id: 3, nome: 'Ana Souza Lima', tipo: 'PROFESSOR' });
    });

    it('com dados inválidos, lança erro e não altera o usuário', () => {
      const usuario = new Usuario(dadosDeUsuario());

      expect(() => usuario.atualizarDados(dadosDeUsuario({ tipo: 'VISITANTE' }))).toThrow(
        ValidationError,
      );
      expect(usuario.tipo).toBe('ALUNO');
    });
  });
});
