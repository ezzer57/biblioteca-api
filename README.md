# Biblioteca API

API RESTful para gerenciar o empréstimo de livros de uma biblioteca escolar. Trabalho final da
disciplina, aplicando princípios SOLID, padrões de projeto (GoF e GRASP), Clean Architecture,
Domain-Driven Design, testes com TDD e documentação com Swagger.

> **Andamento:** projeto concluído para a entrega: CRUD de livros e usuários, o ciclo dos
> empréstimos (emprestar, devolver, listar e buscar) com SQLite (Prisma), validação com Zod,
> tratamento de erros, testes, documentação Swagger, justificativa dos padrões e diagramas.
> Conferido a partir de um clone novo do repositório (`npm install` e `npm start`).

## Integrantes

| Integrante                        | Matrícula  |
| --------------------------------- | ---------- |
| Francisco Nogueira de Lima Júnior | 2023010460 |
| Marcos Felipe Arruda Lima         | 2023010598 |

## Tema e regras de negócio

**Tema:** Sistema de Gerenciamento de Biblioteca. A API controla o acervo (livros e exemplares),
os usuários (alunos e professores) e os empréstimos.

| Entidade   | Atributos principais                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| Livro      | título, autor, ISBN, categoria, quantidade total e quantidade disponível de exemplares                           |
| Usuário    | nome, matrícula, e-mail, tipo (aluno ou professor)                                                               |
| Empréstimo | livro, usuário, data do empréstimo, devolução prevista, data da devolução, status (ativo, devolvido ou atrasado) |

| Código | Regra                                                                                   |
| ------ | --------------------------------------------------------------------------------------- |
| RN01   | Um usuário pode ter no máximo 3 empréstimos em aberto ao mesmo tempo.                   |
| RN02   | O prazo de devolução depende do tipo de usuário: 7 dias para aluno e 14 para professor. |
| RN03   | Usuário com empréstimo atrasado não pode fazer novos empréstimos.                       |
| RN04   | Emprestar diminui e devolver aumenta a quantidade de exemplares disponíveis.            |
| RN05   | Não é possível emprestar um livro sem exemplares disponíveis.                           |
| RN06   | Um empréstimo já devolvido não pode ser devolvido de novo.                              |
| RN07   | ISBN, matrícula e e-mail não podem se repetir.                                          |
| RN08   | Livro ou usuário com empréstimos registrados não pode ser removido.                     |

Modelagem completa (entidades, erros, casos de uso, contratos e endpoints):
[docs/modelagem.md](docs/modelagem.md).

## Padrões de projeto aplicados

| Padrão         | Tipo                                        | Onde                                                                                                                  | Problema que resolve                                                                                                                                                                                                    |
| -------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strategy       | GoF comportamental                          | `src/domain/strategies/`: `PrazoAlunoStrategy` (7 dias) e `PrazoProfessorStrategy` (14 dias)                          | O prazo de devolução muda conforme o tipo de usuário. Cada regra de prazo é uma classe, e um tipo novo de usuário não exige alterar o caso de uso (aberto/fechado).                                                     |
| Factory Method | GoF criacional                              | `src/domain/factories/`: `CriadorEmprestimo` e as subclasses de aluno e professor                                     | Centraliza a criação de um empréstimo válido para cada tipo de usuário. Cada subclasse do criador decide qual política de prazo usar, e `RealizarEmprestimo` escolhe o criador pelo tipo do usuário, sem `if` por tipo. |
| Singleton      | GoF criacional                              | `src/infrastructure/database/Database.js`                                                                             | Garante uma única instância do `PrismaClient`, ou seja, uma única conexão com o banco em toda a aplicação.                                                                                                              |
| Repository     | DDD / GRASP (Pure Fabrication, Indirection) | contratos em `src/domain/repositories/`; implementações em `src/infrastructure/repositories/prisma/` e `.../memoria/` | Os casos de uso dependem de contratos, não do Prisma. O banco pode ser trocado sem mexer nas regras, e os testes usam implementações falsas ou em memória.                                                              |

Princípios GRASP também presentes: **Controller** (os controllers recebem os eventos HTTP),
**Information Expert** (`Livro` controla o próprio estoque e `Emprestimo` sabe se está atrasado),
**Creator** (os criadores de empréstimo), **Polymorphism** (cada tipo de usuário tem a sua
política de prazo, sem `if` por tipo) e **Low Coupling** (dependências injetadas pelo
`container.js`).

Justificativa completa de cada padrão (o problema, a alternativa considerada e trechos do
código), além de GRASP e SOLID: [docs/padroes-de-projeto.md](docs/padroes-de-projeto.md).

## Como rodar o projeto

Pré-requisitos: [Node.js](https://nodejs.org) 18.18 ou superior (recomendado: a versão LTS mais
recente) e npm. Só o `npm run lint` pede Node 20.19+, 22.13+ ou 24+, por exigência do ESLint 10.
No Node 18, o npm pode avisar ao instalar (`EBADENGINE`) que o ESLint pede uma versão mais nova.
É só um aviso: a API, o seed e os testes funcionam (conferido no Node 18.20.8).

```bash
npm install       # instala as dependências e gera o cliente do Prisma
npm run db:seed   # opcional: cadastra livros, usuários e empréstimos de exemplo
npm run dev       # sobe a API
```

Não é preciso configurar nada antes: na primeira execução, `npm run dev`, `npm start` e
`npm run db:seed` criam o `.env` a partir do `.env.example` e aplicam as migrations, o que cria o
banco SQLite em `prisma/dev.db`.

A API sobe em `http://localhost:3000`. Para conferir se está no ar: `GET http://localhost:3000/health`.

| Script                                    | O que faz                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `npm start`                               | sobe a API                                                                     |
| `npm run dev`                             | sobe a API e reinicia a cada alteração                                         |
| `npm run db:seed`                         | cadastra livros, usuários e empréstimos de exemplo (rodar de novo não duplica) |
| `npm run db:migrate`                      | cria uma migration depois de alterar o `prisma/schema.prisma`                  |
| `npm run db:studio`                       | abre o Prisma Studio, para ver e editar os dados no navegador                  |
| `npm run swagger`                         | gera de novo o `swagger.json` a partir das rotas (veja a seção Swagger)        |
| `npm run lint` / `npm run lint:fix`       | verifica / corrige o código com o ESLint                                       |
| `npm run format` / `npm run format:check` | formata / verifica a formatação com o Prettier                                 |

## Dados de exemplo e roteiro de demonstração

O `npm run db:seed` cadastra 4 livros, 3 usuários e 4 empréstimos. Os empréstimos são feitos pelos
mesmos casos de uso da API, com um relógio que volta alguns dias no tempo. Assim o banco já começa
com um empréstimo devolvido, um atrasado e dois no prazo:

| Empréstimo | Usuário                      | Livro                                  | Situação                                                 |
| ---------- | ---------------------------- | -------------------------------------- | -------------------------------------------------------- |
| 1          | Ana Souza (1), aluna         | Arquitetura Limpa (2)                  | `DEVOLVIDO`: pegou há 20 dias e devolveu há 15           |
| 2          | Bruno Lima (2), aluno        | Padrões de Projeto (3), único exemplar | `ATRASADO`: pegou há 10 dias, e o prazo de 7 venceu há 3 |
| 3          | Ana Souza (1), aluna         | Código Limpo (1)                       | `ATIVO`: pegou há 2 dias, prazo de 7 dias                |
| 4          | Carla Mendes (3), professora | Domain-Driven Design (4)               | `ATIVO`: pegou há 1 dia, prazo de 14 dias                |

Entre parênteses estão os ids num banco novo, e o seed lista os empréstimos com os ids no fim. Os
dias contam a partir de quando o seed rodou.

Roteiro, nesta ordem, pelo Swagger (`/api-docs`, botão **Try it out**) ou pelo Postman:

1. **RN02**: `GET /emprestimos` → 200. O empréstimo 3 (aluna) vence 7 dias depois de feito, e o 4
   (professora), 14. O 2 aparece como `ATRASADO`: o banco guarda `ATIVO`, e o atraso é calculado
   na hora.
2. **RN03**: `POST /emprestimos` com `{ "usuarioId": 2, "livroId": 1 }` → 422, "Usuário possui
   empréstimo atrasado".
3. **RN05**: `POST /emprestimos` com `{ "usuarioId": 1, "livroId": 3 }` → 422, "Padrões de
   Projeto" não tem exemplares disponíveis.
4. **RN06**: `PATCH /emprestimos/1/devolucao` → 422, "Este empréstimo já foi devolvido".
5. **RN08**: `DELETE /livros/2` → 409. O livro tem um empréstimo registrado, mesmo que já
   devolvido.
6. **RN07**: `POST /usuarios` com o exemplo que o Swagger já preenche (Ana Souza, matrícula
   `2026001`) → 409, a matrícula já existe.
7. **RN04**: `PATCH /emprestimos/2/devolucao` → 200, Bruno devolve com atraso. Depois,
   `GET /livros/3` mostra 1 exemplar disponível, e não mais 0.
8. **RN03 de novo**: `POST /emprestimos` com `{ "usuarioId": 2, "livroId": 3 }` → 201. Sem
   atraso, Bruno pode pegar livros outra vez.
9. **RN01**: `POST /emprestimos` com `"usuarioId": 1` e `"livroId"` 2, depois 4, depois 1 → 201,
   201 e 422. Ana chega a 3 empréstimos em aberto, e o quarto é recusado.

Para voltar aos dados de exemplo depois de uma demonstração: pare a API, apague o arquivo
`prisma/dev.db` e rode `npm run db:seed` de novo. O banco é recriado e populado do zero.

## Como rodar os testes

```bash
npm test
npm run test:coverage
```

- **Unitários** (`tests/unit`): entidades, casos de uso com repositories falsos (`jest.fn`), o
  Singleton do banco com o Prisma trocado por um falso (`jest.mock`), o container, o
  `errorHandler` e os contratos dos repositories.
- **Integração** (`tests/integration`): as rotas HTTP com Supertest, passando por validação,
  casos de uso e tratamento de erros. Usam os repositories em memória, então não precisam de
  banco. Os de empréstimos recebem um relógio falso no lugar da data do sistema, para adiantar
  os dias e ver um empréstimo atrasar.
- **Repositories** (`tests/integration/repositories.test.js`): os mesmos testes rodam nas duas
  implementações, em memória e com Prisma. A com Prisma grava num banco SQLite só dos testes
  (`prisma/teste.db`), criado pelas migrations no começo e apagado no fim, sem tocar no
  `dev.db`. Passar nas duas mostra que elas cumprem o mesmo contrato e podem ser trocadas uma
  pela outra.
- **Documentação** (`tests/integration/swagger.test.js`): confere que toda rota da API está no
  Swagger, que o `swagger.json` está atualizado e que os exemplos de resposta documentados,
  inclusive todos os de erro, são iguais ao que a API devolve.

### Resultado

Conferido em 08/12/2026 com `npm run test:coverage`: **323 testes em 19 arquivos, todos
passando** (140 unitários e 183 de integração), com **100% de cobertura** do código em `src/`. Só
o `server.js`, que apenas sobe o servidor, fica fora da conta.

| Métrica    | O que mede                         | Resultado         |
| ---------- | ---------------------------------- | ----------------- |
| Statements | instruções executadas              | 100% (677 de 677) |
| Branches   | caminhos de cada `if`, `?:` e `&&` | 100% (172 de 172) |
| Functions  | funções chamadas                   | 100% (182 de 182) |
| Lines      | linhas executadas                  | 100% (669 de 669) |

O `test:coverage` gera o relatório em `coverage/` (o detalhado, arquivo por arquivo, fica em
`coverage/lcov-report/index.html`) e **falha se a cobertura ficar abaixo de 40%**, o mínimo
exigido.

## Documentação da API (Swagger)

Com a API rodando, a documentação fica em **`http://localhost:3000/api-docs`**: cada endpoint
com descrição, parâmetros, corpo, respostas e exemplos, inclusive dos erros. O botão
**Try it out** chama a API pela própria página. O documento OpenAPI puro fica em
`http://localhost:3000/api-docs.json`, para importar no Postman ou em outra ferramenta.

| Recurso     | Endpoints                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------- |
| Livros      | `GET /livros`, `GET /livros/:id`, `POST /livros`, `PUT /livros/:id`, `DELETE /livros/:id`           |
| Usuários    | `GET /usuarios`, `GET /usuarios/:id`, `POST /usuarios`, `PUT /usuarios/:id`, `DELETE /usuarios/:id` |
| Empréstimos | `POST /emprestimos`, `GET /emprestimos`, `GET /emprestimos/:id`, `PATCH /emprestimos/:id/devolucao` |
| Saúde       | `GET /health`                                                                                       |

Como a documentação é gerada: o
[swagger-autogen](https://www.npmjs.com/package/swagger-autogen) lê as rotas a partir do
`src/app.js`, junto com os comentários `#swagger` dentro de cada rota (em
`src/interfaces/routes/`). Schemas, exemplos e respostas reaproveitadas ficam em
`scripts/swagger/documento.js`. O resultado é o `swagger.json` da raiz, versionado com o código
e servido pelo `swagger-ui-express`. Depois de mudar uma rota ou a documentação, rode
`npm run swagger`: um teste falha se o `swagger.json` ficar desatualizado.

Status codes, filtros e regras de validação de cada endpoint: [docs/modelagem.md](docs/modelagem.md#endpoints).

## Estrutura de pastas

```text
src/
├── domain/               # regras de negócio em JavaScript puro (sem Express, Prisma ou Zod)
│   ├── entities/         # Livro, Usuario, Emprestimo
│   ├── repositories/     # contratos (interfaces) dos repositories
│   ├── strategies/       # Strategy: prazo de devolução por tipo de usuário
│   ├── factories/        # Factory Method: criação de empréstimos
│   └── errors/           # erros de domínio (NotFound, Conflict, BusinessRule...)
├── application/
│   └── useCases/         # um caso de uso por classe (CriarLivro, RealizarEmprestimo...)
├── infrastructure/
│   ├── database/         # Singleton do PrismaClient
│   └── repositories/     # implementações dos contratos: prisma/ (banco) e memoria/ (testes)
├── interfaces/
│   ├── controllers/      # traduzem HTTP para os casos de uso, sem regra de negócio
│   ├── routes/           # rotas Express de cada recurso
│   ├── middlewares/      # validação (Zod) e tratamento de erros
│   └── validators/       # schemas Zod de entrada
├── utils/                # funções utilitárias
├── container.js          # Composition Root: cria e injeta as dependências
├── app.js                # configuração do Express (sem listen; usada pelos testes)
└── server.js             # sobe o servidor HTTP
tests/
├── unit/                 # domínio, casos de uso e peças isoladas, com mocks
├── integration/          # rotas HTTP com Supertest, repositories e documentação Swagger
└── helpers/              # dados de exemplo usados pelos testes
prisma/                   # schema, migrations e seed do banco SQLite
scripts/                  # prepara o .env e o banco antes de subir a API
└── swagger/              # gera o swagger.json (npm run swagger)
docs/                     # modelagem, padrões de projeto e diagramas
└── imagens/              # diagramas exportados em PNG
swagger.json              # documento OpenAPI servido em /api-docs (gerado)
```

Regra de dependência: `interfaces` depende de `application`, que depende de `domain`. A
`infrastructure` implementa os contratos do `domain`, e o `domain` não depende de nenhuma outra
camada.

Diagramas: [classes](docs/diagrama-classes.md) e [arquitetura](docs/diagrama-arquitetura.md),
também em PNG na pasta [docs/imagens](docs/imagens).

## Desenvolvimento com TDD

Funcionalidade escolhida: **RN03, usuário com empréstimo atrasado não pode pegar outro livro**,
no caso de uso `RealizarEmprestimo`. Cada etapa do ciclo ficou em um commit:

| Etapa       | Commit                                                                                                 | O que foi feito                                                                                                                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vermelho    | [`3b7eda7`](https://github.com/ezzer57/biblioteca-api/commit/3b7eda7a7ee71d9354df3bd2bbea93aec558f17f) | Dois testes escritos antes do código: quem tem empréstimo atrasado recebe `BusinessRuleError` e nada é gravado; e o atraso é conferido antes do limite de 3 empréstimos (RN01). Os dois falham, porque a regra ainda não existe. |
| Verde       | [`3b32a8d`](https://github.com/ezzer57/biblioteca-api/commit/3b32a8d47a2d3561396dbf4208babee097352138) | O mínimo para os testes passarem: antes da RN01, se algum empréstimo em aberto do usuário já passou da data prevista, o caso de uso lança `BusinessRuleError`.                                                                   |
| Refatoração | [`3455f3e`](https://github.com/ezzer57/biblioteca-api/commit/3455f3e7b64fc1bdb4a86c82ffd4bce17cdae225) | Sem mudar o comportamento: RN03 e RN01 foram para um método privado, a escolha do criador para outro, e a data de hoje passou a ser lida uma vez só. Os testes passaram sem alteração.                                           |

Para ver o vermelho, rode `npm test` no commit `3b7eda7`: só os 2 testes da RN03 falham. Eles
estão no bloco "RN03" de
[`RealizarEmprestimo.test.js`](tests/unit/application/useCases/RealizarEmprestimo.test.js). A
regra também é conferida pela API, com o relógio adiantado, em
[`emprestimos.test.js`](tests/integration/emprestimos.test.js).

## Fluxo de trabalho

Branches, commits e Pull Requests seguem o [CONTRIBUTING.md](CONTRIBUTING.md).

As tarefas ficam nas [issues](https://github.com/ezzer57/biblioteca-api/issues?q=is%3Aissue) do
repositório e no quadro [Biblioteca API](https://github.com/users/ezzer57/projects/1) do GitHub
Projects, com as colunas A fazer, Em andamento e Feito. Um Pull Request ligado a uma issue
(`Closes #N` na descrição) fecha a issue quando entra na `main`, e o card vai para Feito. As
issues das tarefas concluídas antes do quadro (#10 a #17) foram registradas depois, cada uma
apontando para o commit ou o Pull Request em que a tarefa foi feita.
