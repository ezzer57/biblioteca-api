const request = require('supertest');
const { createApp } = require('../../src/app');
const { buildContainer, criarRepositoriesEmMemoria } = require('../../src/container');
const { dadosDeLivro, dadosDeUsuario } = require('../helpers/dados');
const { registrarEmprestimo } = require('../helpers/emprestimos');

const BRUNO = {
  nome: 'Bruno Lima',
  matricula: '2026002',
  email: 'bruno.lima@example.com',
  tipo: 'ALUNO',
};
const CARLA = {
  nome: 'Carla Mendes',
  matricula: 'P1001',
  email: 'carla.mendes@example.com',
  tipo: 'PROFESSOR',
};

describe('API de usuários', () => {
  let app;
  let repositories;

  beforeEach(() => {
    repositories = criarRepositoriesEmMemoria();
    app = createApp(buildContainer({ repositories }));
  });

  const cadastrarUsuario = (dados = dadosDeUsuario()) => request(app).post('/usuarios').send(dados);

  describe('POST /usuarios', () => {
    it('cadastra o usuário e responde 201 com o endereço dele', async () => {
      const resposta = await cadastrarUsuario();

      expect(resposta.status).toBe(201);
      expect(resposta.headers.location).toBe('/usuarios/1');
      expect(resposta.body).toEqual({ id: 1, ...dadosDeUsuario() });
    });

    it('guarda o e-mail sem espaços e em minúsculas', async () => {
      const resposta = await cadastrarUsuario(
        dadosDeUsuario({ email: '  Ana.Souza@Example.COM ' }),
      );

      expect(resposta.status).toBe(201);
      expect(resposta.body.email).toBe('ana.souza@example.com');
    });

    it('responde 400 apontando cada campo inválido', async () => {
      const resposta = await cadastrarUsuario({ nome: 'Ana', email: 'ana@', tipo: 'VISITANTE' });

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'matricula', local: 'body', mensagem: 'Campo obrigatório' },
        { campo: 'email', local: 'body', mensagem: 'E-mail inválido' },
        { campo: 'tipo', local: 'body', mensagem: expect.stringContaining('ALUNO') },
      ]);
    });

    it('responde 409 para matrícula já cadastrada (RN07)', async () => {
      await cadastrarUsuario();

      const resposta = await cadastrarUsuario({ ...BRUNO, matricula: '2026001' });

      expect(resposta.status).toBe(409);
      expect(resposta.body).toEqual({
        erro: 'ConflictError',
        mensagem: 'Já existe um usuário com a matrícula 2026001',
        detalhes: [],
      });
    });

    it('responde 409 para e-mail já cadastrado, mesmo com maiúsculas (RN07)', async () => {
      await cadastrarUsuario();

      const resposta = await cadastrarUsuario({ ...BRUNO, email: 'ANA.SOUZA@example.com' });

      expect(resposta.status).toBe(409);
      expect(resposta.body.mensagem).toBe(
        'Já existe um usuário com o e-mail ana.souza@example.com',
      );
    });
  });

  describe('GET /usuarios', () => {
    beforeEach(async () => {
      await cadastrarUsuario();
      await cadastrarUsuario(BRUNO);
      await cadastrarUsuario(CARLA);
    });

    it('lista todos os usuários', async () => {
      const resposta = await request(app).get('/usuarios');

      expect(resposta.status).toBe(200);
      expect(resposta.body.map((usuario) => usuario.nome)).toEqual([
        'Ana Souza',
        'Bruno Lima',
        'Carla Mendes',
      ]);
    });

    it('filtra por trecho do nome, sem diferenciar maiúsculas', async () => {
      const resposta = await request(app).get('/usuarios').query({ nome: 'LIMA' });

      expect(resposta.body.map((usuario) => usuario.nome)).toEqual(['Bruno Lima']);
    });

    it('filtra por tipo', async () => {
      const resposta = await request(app).get('/usuarios').query({ tipo: 'PROFESSOR' });

      expect(resposta.body.map((usuario) => usuario.nome)).toEqual(['Carla Mendes']);
    });

    it('responde 400 para tipo desconhecido', async () => {
      const resposta = await request(app).get('/usuarios').query({ tipo: 'aluno' });

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        expect.objectContaining({ campo: 'tipo', local: 'query' }),
      ]);
    });
  });

  describe('GET /usuarios/:id', () => {
    it('devolve o usuário', async () => {
      await cadastrarUsuario();

      const resposta = await request(app).get('/usuarios/1');

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual({ id: 1, ...dadosDeUsuario() });
    });

    it('responde 404 para usuário inexistente', async () => {
      const resposta = await request(app).get('/usuarios/42');

      expect(resposta.status).toBe(404);
      expect(resposta.body.mensagem).toBe('Usuário 42 não encontrado');
    });

    it('responde 400 para id inválido', async () => {
      const resposta = await request(app).get('/usuarios/abc');

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes[0]).toMatchObject({ campo: 'id', local: 'params' });
    });
  });

  describe('PUT /usuarios/:id', () => {
    beforeEach(async () => {
      await cadastrarUsuario();
      await cadastrarUsuario(BRUNO);
    });

    it('substitui os dados', async () => {
      const novosDados = dadosDeUsuario({ nome: 'Ana Souza Lima', tipo: 'PROFESSOR' });

      const resposta = await request(app).put('/usuarios/1').send(novosDados);

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual({ id: 1, ...novosDados });
    });

    it('aceita manter a própria matrícula e o próprio e-mail', async () => {
      const resposta = await request(app).put('/usuarios/1').send(dadosDeUsuario());

      expect(resposta.status).toBe(200);
    });

    it('responde 409 para a matrícula de outro usuário (RN07)', async () => {
      const resposta = await request(app)
        .put('/usuarios/1')
        .send(dadosDeUsuario({ matricula: BRUNO.matricula }));

      expect(resposta.status).toBe(409);
      expect(resposta.body.mensagem).toBe('Já existe um usuário com a matrícula 2026002');
    });

    it('responde 404 para usuário inexistente', async () => {
      const resposta = await request(app).put('/usuarios/42').send(dadosDeUsuario());

      expect(resposta.status).toBe(404);
    });

    it('responde 400 para corpo inválido', async () => {
      const resposta = await request(app)
        .put('/usuarios/1')
        .send(dadosDeUsuario({ email: 'sem-arroba' }));

      expect(resposta.status).toBe(400);
      expect(resposta.body.detalhes).toEqual([
        { campo: 'email', local: 'body', mensagem: 'E-mail inválido' },
      ]);
    });
  });

  describe('DELETE /usuarios/:id', () => {
    it('remove o usuário e responde 204 sem corpo', async () => {
      await cadastrarUsuario();

      const resposta = await request(app).delete('/usuarios/1');

      expect(resposta.status).toBe(204);
      expect(resposta.text).toBe('');
      expect((await request(app).get('/usuarios/1')).status).toBe(404);
    });

    it('responde 404 para usuário inexistente', async () => {
      const resposta = await request(app).delete('/usuarios/42');

      expect(resposta.status).toBe(404);
    });

    it('responde 409 para usuário com empréstimos registrados (RN08)', async () => {
      await cadastrarUsuario();
      await request(app).post('/livros').send(dadosDeLivro());
      await registrarEmprestimo(repositories, { livroId: 1, usuarioId: 1 });

      const resposta = await request(app).delete('/usuarios/1');

      expect(resposta.status).toBe(409);
      expect(resposta.body.mensagem).toBe(
        'O usuário 1 tem empréstimos registrados e não pode ser removido',
      );
    });
  });
});
