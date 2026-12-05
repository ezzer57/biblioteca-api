# Modelagem do domínio

Este documento é o contrato entre os integrantes: entidades, regras, erros, casos de uso,
repositories e endpoints. Com ele combinado, A (camada HTTP) e B (casos de uso) trabalham em
paralelo sem um esperar o outro. Se algo aqui mudar, atualizem no mesmo PR da mudança.

## Linguagem ubíqua

| Termo      | Significado                                                     |
| ---------- | --------------------------------------------------------------- |
| Livro      | Obra do acervo. Tem um ou mais exemplares.                      |
| Exemplar   | Cópia física de um livro. O sistema controla só a quantidade.   |
| Usuário    | Quem pega livros emprestados: aluno ou professor.               |
| Empréstimo | Retirada de um exemplar de um livro por um usuário.             |
| Prazo      | Dias até a devolução prevista. Depende do tipo de usuário.      |
| Em aberto  | Empréstimo ainda não devolvido (`ATIVO` ou `ATRASADO`).         |
| Atrasado   | Empréstimo em aberto cuja data prevista de devolução já passou. |

## Entidades

### Livro

| Atributo               | Tipo    | Regras                                                                   |
| ---------------------- | ------- | ------------------------------------------------------------------------ |
| `id`                   | inteiro | gerado pelo banco                                                        |
| `titulo`               | texto   | obrigatório                                                              |
| `autor`                | texto   | obrigatório                                                              |
| `isbn`                 | texto   | obrigatório, único (RN07), 10 ou 13 dígitos                              |
| `categoria`            | texto   | obrigatório                                                              |
| `quantidadeTotal`      | inteiro | mínimo 1                                                                 |
| `quantidadeDisponivel` | inteiro | entre 0 e `quantidadeTotal`; controlado pelo sistema, não vem do cliente |

Comportamentos:

- `temExemplarDisponivel()`: `quantidadeDisponivel > 0`.
- `emprestar()`: diminui `quantidadeDisponivel` em 1. Sem exemplar, lança `BusinessRuleError` (RN04, RN05).
- `devolver()`: aumenta `quantidadeDisponivel` em 1, sem passar de `quantidadeTotal` (RN04).
- `alterarQuantidadeTotal(nova)`: a nova quantidade não pode ser menor que a de exemplares
  emprestados (lança `BusinessRuleError`); a quantidade disponível é recalculada.

### Usuário

| Atributo    | Tipo                   | Regras                                       |
| ----------- | ---------------------- | -------------------------------------------- |
| `id`        | inteiro                | gerado pelo banco                            |
| `nome`      | texto                  | obrigatório                                  |
| `matricula` | texto                  | obrigatório, único (RN07)                    |
| `email`     | texto                  | obrigatório, único (RN07), formato de e-mail |
| `tipo`      | `ALUNO` ou `PROFESSOR` | obrigatório; define o prazo (RN02)           |

### Empréstimo

| Atributo                | Tipo                               | Regras                                             |
| ----------------------- | ---------------------------------- | -------------------------------------------------- |
| `id`                    | inteiro                            | gerado pelo banco                                  |
| `livroId`               | inteiro                            | livro emprestado                                   |
| `usuarioId`             | inteiro                            | quem pegou o livro                                 |
| `dataEmprestimo`        | data/hora                          | definida pelo sistema no momento do empréstimo     |
| `dataDevolucaoPrevista` | data/hora                          | `dataEmprestimo` + prazo do tipo de usuário (RN02) |
| `dataDevolucao`         | data/hora ou `null`                | preenchida na devolução                            |
| `status`                | `ATIVO`, `DEVOLVIDO` ou `ATRASADO` | veja abaixo                                        |

`ATRASADO` não depende de rotina agendada: a própria entidade calcula (GRASP Information Expert).
Um empréstimo em aberto cuja data prevista já passou está atrasado.

Comportamentos:

- `estaEmAberto()`: status diferente de `DEVOLVIDO`.
- `estaAtrasado(hoje)`: em aberto e `hoje` depois de `dataDevolucaoPrevista`.
- `atualizarStatus(hoje)`: passa para `ATRASADO` quando `estaAtrasado(hoje)`.
- `devolver(hoje)`: marca `DEVOLVIDO` e grava `dataDevolucao`. Se já foi devolvido, lança
  `BusinessRuleError` (RN06).

### Relacionamentos

- Um usuário tem zero ou mais empréstimos; cada empréstimo pertence a exatamente um usuário.
- Um livro aparece em zero ou mais empréstimos; cada empréstimo é de exatamente um livro.

## Regras de negócio

| Código | Regra                                                               | Onde fica                                   |
| ------ | ------------------------------------------------------------------- | ------------------------------------------- |
| RN01   | Um usuário pode ter no máximo 3 empréstimos em aberto.              | `RealizarEmprestimo`                        |
| RN02   | Prazo de devolução: 7 dias para aluno, 14 para professor.           | Strategy de prazo                           |
| RN03   | Usuário com empréstimo atrasado não pode pegar outro livro.         | `RealizarEmprestimo` (desenvolvida com TDD) |
| RN04   | Emprestar diminui e devolver aumenta os exemplares disponíveis.     | `Livro.emprestar()` e `Livro.devolver()`    |
| RN05   | Não se empresta livro sem exemplar disponível.                      | `Livro.emprestar()`                         |
| RN06   | Empréstimo devolvido não pode ser devolvido de novo.                | `Emprestimo.devolver()`                     |
| RN07   | ISBN, matrícula e e-mail não se repetem.                            | casos de uso de criar e atualizar           |
| RN08   | Livro ou usuário com empréstimos registrados não pode ser removido. | `RemoverLivro` e `RemoverUsuario`           |

Ordem das verificações em `RealizarEmprestimo` (os testes dependem dela):

1. o usuário existe (senão, `NotFoundError`);
2. o livro existe (senão, `NotFoundError`);
3. RN03: o usuário não tem empréstimo atrasado;
4. RN01: o usuário tem menos de 3 empréstimos em aberto;
5. RN05: o livro tem exemplar disponível;
6. cria o empréstimo pelo criador do tipo do usuário (RN02);
7. `livro.emprestar()` e grava empréstimo e estoque juntos (RN04).

## Padrões de projeto planejados

| Padrão                 | Classes                                                                                | Papel                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Strategy (GoF)         | `PrazoDevolucaoStrategy` (contrato), `PrazoAlunoStrategy`, `PrazoProfessorStrategy`    | encapsula o cálculo do prazo; um tipo novo de usuário vira uma classe nova                                     |
| Factory Method (GoF)   | `CriadorEmprestimo` (abstrata), `CriadorEmprestimoAluno`, `CriadorEmprestimoProfessor` | `criar()` monta o empréstimo e chama o factory method `criarPoliticaDePrazo()`, que cada subclasse sobrescreve |
| Singleton (GoF)        | `Database`, em `infrastructure/database`                                               | `Database.getInstance()` devolve sempre o mesmo `PrismaClient`                                                 |
| Repository (DDD/GRASP) | contratos em `domain/repositories`, implementações em `infrastructure/repositories`    | os casos de uso não conhecem o Prisma; nos testes entram implementações falsas                                 |

Como Factory Method e Strategy se encaixam:

```js
class CriadorEmprestimo {
  criar({ usuario, livro, dataEmprestimo }) {
    const politica = this.criarPoliticaDePrazo(); // factory method
    return new Emprestimo({
      usuarioId: usuario.id,
      livroId: livro.id,
      dataEmprestimo,
      dataDevolucaoPrevista: politica.calcularDataPrevista(dataEmprestimo),
      status: 'ATIVO',
    });
  }

  criarPoliticaDePrazo() {
    throw new Error('Implemente nas subclasses');
  }
}

class CriadorEmprestimoAluno extends CriadorEmprestimo {
  criarPoliticaDePrazo() {
    return new PrazoAlunoStrategy();
  }
}
```

`RealizarEmprestimo` recebe pelo construtor um mapa com uma instância de cada criador
(`{ ALUNO: ..., PROFESSOR: ... }`) e escolhe o criador pelo `usuario.tipo`. Um tipo novo de
usuário entra com uma Strategy e um criador novos, sem alterar o caso de uso.

## Erros

As classes de erro ficam em `src/domain/errors/` e **não conhecem HTTP**. Quem traduz o erro em
status code é o `errorHandler`, na camada interfaces.

| Classe              | Quem lança                                        | HTTP                       |
| ------------------- | ------------------------------------------------- | -------------------------- |
| `ValidationError`   | middleware `validate` (Zod)                       | 400                        |
| `NotFoundError`     | casos de uso                                      | 404                        |
| `ConflictError`     | casos de uso (RN07, RN08)                         | 409                        |
| `BusinessRuleError` | entidades e casos de uso (RN01, RN03, RN05, RN06) | 422                        |
| qualquer outro erro | —                                                 | 500, com mensagem genérica |

Corpo padrão das respostas de erro:

```json
{
  "erro": "BusinessRuleError",
  "mensagem": "Usuário possui empréstimo atrasado",
  "detalhes": []
}
```

`detalhes` só vem preenchido no 400, com os campos que o Zod apontou como inválidos.

## Contratos dos repositories

Todos os métodos são assíncronos (retornam `Promise`). Nas buscas, "não encontrado" é `null`, não
erro: quem decide lançar `NotFoundError` é o caso de uso.

| Repository             | Métodos                                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LivroRepository`      | `criar(livro)`, `buscarPorId(id)`, `buscarPorIsbn(isbn)`, `listar({ titulo, autor, categoria })`, `atualizar(livro)`, `remover(id)`                                                                                                             |
| `UsuarioRepository`    | `criar(usuario)`, `buscarPorId(id)`, `buscarPorMatricula(matricula)`, `buscarPorEmail(email)`, `listar({ nome, tipo })`, `atualizar(usuario)`, `remover(id)`                                                                                    |
| `EmprestimoRepository` | `buscarPorId(id)`, `listar({ status, usuarioId, livroId })`, `listarEmAbertoPorUsuario(usuarioId)`, `existePorLivro(livroId)`, `existePorUsuario(usuarioId)`, `registrarEmprestimo(emprestimo, livro)`, `registrarDevolucao(emprestimo, livro)` |

`registrarEmprestimo` e `registrarDevolucao` gravam o empréstimo e o estoque do livro numa única
transação (`prisma.$transaction`), para o estoque não ficar inconsistente se algo falhar no meio.

## Casos de uso

Convenção: uma classe por caso de uso, com um único método público `executar(entrada)`. As
dependências chegam pelo construtor, como objeto: `new CriarLivro({ livroRepository })`. A data
atual vem de um `dateProvider` injetado (`{ hoje: () => new Date() }`), para os testes
controlarem o tempo.

| Caso de uso          | Entrada                                                   | Saída        | Erros (HTTP)                                       |
| -------------------- | --------------------------------------------------------- | ------------ | -------------------------------------------------- |
| `CriarLivro`         | `titulo`, `autor`, `isbn`, `categoria`, `quantidadeTotal` | Livro        | 409 (RN07)                                         |
| `ListarLivros`       | filtros opcionais `titulo`, `autor`, `categoria`          | Livro[]      | —                                                  |
| `BuscarLivro`        | `id`                                                      | Livro        | 404                                                |
| `AtualizarLivro`     | `id` e os mesmos campos de criar                          | Livro        | 404, 409 (RN07), 422 (total menor que emprestados) |
| `RemoverLivro`       | `id`                                                      | —            | 404, 409 (RN08)                                    |
| `CriarUsuario`       | `nome`, `matricula`, `email`, `tipo`                      | Usuário      | 409 (RN07)                                         |
| `ListarUsuarios`     | filtros opcionais `nome`, `tipo`                          | Usuário[]    | —                                                  |
| `BuscarUsuario`      | `id`                                                      | Usuário      | 404                                                |
| `AtualizarUsuario`   | `id` e os mesmos campos de criar                          | Usuário      | 404, 409 (RN07)                                    |
| `RemoverUsuario`     | `id`                                                      | —            | 404, 409 (RN08)                                    |
| `RealizarEmprestimo` | `usuarioId`, `livroId`                                    | Empréstimo   | 404, 422 (RN01, RN03, RN05)                        |
| `DevolverEmprestimo` | `id`                                                      | Empréstimo   | 404, 422 (RN06)                                    |
| `ListarEmprestimos`  | filtros opcionais `status`, `usuarioId`, `livroId`        | Empréstimo[] | —                                                  |
| `BuscarEmprestimo`   | `id`                                                      | Empréstimo   | 404                                                |

## Endpoints

| Método | Rota                         | Caso de uso          | Sucesso | Erros              |
| ------ | ---------------------------- | -------------------- | ------- | ------------------ |
| GET    | `/livros`                    | `ListarLivros`       | 200     | 400                |
| GET    | `/livros/:id`                | `BuscarLivro`        | 200     | 400, 404           |
| POST   | `/livros`                    | `CriarLivro`         | 201     | 400, 409           |
| PUT    | `/livros/:id`                | `AtualizarLivro`     | 200     | 400, 404, 409, 422 |
| DELETE | `/livros/:id`                | `RemoverLivro`       | 204     | 400, 404, 409      |
| GET    | `/usuarios`                  | `ListarUsuarios`     | 200     | 400                |
| GET    | `/usuarios/:id`              | `BuscarUsuario`      | 200     | 400, 404           |
| POST   | `/usuarios`                  | `CriarUsuario`       | 201     | 400, 409           |
| PUT    | `/usuarios/:id`              | `AtualizarUsuario`   | 200     | 400, 404, 409      |
| DELETE | `/usuarios/:id`              | `RemoverUsuario`     | 204     | 400, 404, 409      |
| POST   | `/emprestimos`               | `RealizarEmprestimo` | 201     | 400, 404, 422      |
| GET    | `/emprestimos`               | `ListarEmprestimos`  | 200     | 400                |
| GET    | `/emprestimos/:id`           | `BuscarEmprestimo`   | 200     | 400, 404           |
| PATCH  | `/emprestimos/:id/devolucao` | `DevolverEmprestimo` | 200     | 400, 404, 422      |

Todos os endpoints podem responder 500 (erro inesperado), e isso também vai para o Swagger. Nas
rotas com `:id`, o 400 indica um id que não é inteiro positivo.

## Decisões registradas

- **Prisma 6 fixado** (`^6.19`): desde a v7 a configuração mudou (`prisma.config`, driver adapters)
  e os tutoriais seguem o fluxo da v6. Além disso, `npm i prisma` sem versão instala a tag
  `latest`, que hoje aponta para um 8.0 RC.
- **CommonJS** (`require`): com ESM, o Jest precisa de flag experimental e o `jest.mock` muda.
- **ESLint 10 com `eslint.config.js`** (flat config), no lugar do `.eslintrc.json` da estrutura de
  exemplo do enunciado, que é o formato legado.
- **`ATRASADO` calculado** pela entidade a partir da data prevista, sem rotina agendada.
- **Erros sem HTTP**: o domínio lança erros semânticos e o `errorHandler` traduz em status code.
- **Empréstimo e devolução atômicos**, dentro do repository (`$transaction`).
- **`app.js` separado de `server.js`**: o Supertest usa a app sem abrir porta.
