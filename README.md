# Biblioteca API

API RESTful para gerenciar o empréstimo de livros de uma biblioteca escolar. Trabalho final da
disciplina, aplicando princípios SOLID, padrões de projeto (GoF e GRASP), Clean Architecture,
Domain-Driven Design, testes com TDD e documentação com Swagger.

> **Andamento:** Fase 0 concluída (estrutura, ferramentas e modelagem). CRUD, regras de negócio e
> Swagger em desenvolvimento.

## Integrantes

| Integrante             | GitHub    | Responsabilidades principais                                                |
| ---------------------- | --------- | --------------------------------------------------------------------------- |
| _Nome do integrante A_ | _usuário_ | entidades, banco de dados, controllers, rotas, validação e Swagger          |
| _Nome do integrante B_ | _usuário_ | repositories, casos de uso, padrões de projeto, testes (TDD) e documentação |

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

> Planejados na Fase 0. A coluna "Onde" será atualizada com os arquivos reais durante a
> implementação.

| Padrão         | Tipo                                        | Onde                                                            | Problema que resolve                                                                                                                                                |
| -------------- | ------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strategy       | GoF comportamental                          | `src/domain/strategies/`                                        | O prazo de devolução muda conforme o tipo de usuário. Cada regra de prazo é uma classe, e um tipo novo de usuário não exige alterar o caso de uso (aberto/fechado). |
| Factory Method | GoF criacional                              | `src/domain/factories/`                                         | Centraliza a criação de um empréstimo válido para cada tipo de usuário. Cada subclasse do criador decide qual política de prazo usar.                               |
| Singleton      | GoF criacional                              | `src/infrastructure/database/`                                  | Garante uma única instância do `PrismaClient`, ou seja, uma única conexão com o banco em toda a aplicação.                                                          |
| Repository     | DDD / GRASP (Pure Fabrication, Indirection) | `src/domain/repositories/` e `src/infrastructure/repositories/` | Os casos de uso dependem de contratos, não do Prisma. O banco pode ser trocado sem mexer nas regras, e os testes usam implementações falsas.                        |

Princípios GRASP também presentes: **Controller** (os controllers recebem os eventos HTTP),
**Information Expert** (`Livro` controla o próprio estoque e `Emprestimo` sabe se está atrasado),
**Creator** (os criadores de empréstimo) e **Low Coupling** (dependências injetadas pelo
`container.js`).

## Como rodar o projeto

Pré-requisitos: [Node.js](https://nodejs.org) 20.19+, 22.13+ ou 24+ (recomendado: a versão LTS mais recente) e npm.

```bash
npm install
cp .env.example .env
npm run dev
```

A API sobe em `http://localhost:3000`. Para conferir se está no ar: `GET http://localhost:3000/health`.

| Script                                    | O que faz                                      |
| ----------------------------------------- | ---------------------------------------------- |
| `npm start`                               | sobe a API                                     |
| `npm run dev`                             | sobe a API e reinicia a cada alteração         |
| `npm run lint` / `npm run lint:fix`       | verifica / corrige o código com o ESLint       |
| `npm run format` / `npm run format:check` | formata / verifica a formatação com o Prettier |

## Como rodar os testes

```bash
npm test
npm run test:coverage
```

O `test:coverage` gera o relatório em `coverage/` e **falha se a cobertura ficar abaixo de 40%**,
o mínimo exigido.

## Documentação da API (Swagger)

Com a API rodando: `http://localhost:3000/api-docs` (disponível a partir da Fase 3).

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
│   └── repositories/     # implementações dos contratos com o Prisma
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
├── unit/                 # casos de uso e domínio, com mocks
└── integration/          # rotas HTTP com Supertest
docs/                     # modelagem, diagramas e justificativas
```

Regra de dependência: `interfaces` depende de `application`, que depende de `domain`. A
`infrastructure` implementa os contratos do `domain`, e o `domain` não depende de nenhuma outra
camada.

Diagramas: [classes](docs/diagrama-classes.md) e [arquitetura](docs/diagrama-arquitetura.md).

## Desenvolvimento com TDD

> A preencher na Fase 2: a funcionalidade escolhida (RN03, bloqueio de empréstimo para usuário
> com atraso) e os links dos commits de cada etapa (vermelho, verde e refatoração).

## Fluxo de trabalho

Branches, commits e Pull Requests seguem o [CONTRIBUTING.md](CONTRIBUTING.md).
