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

| Atributo               | Tipo    | Regras                                                                                   |
| ---------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `id`                   | inteiro | gerado pelo banco                                                                        |
| `titulo`               | texto   | obrigatório                                                                              |
| `autor`                | texto   | obrigatório                                                                              |
| `isbn`                 | texto   | obrigatório, único (RN07); ISBN-10 ou ISBN-13, só dígitos (o ISBN-10 pode terminar em X) |
| `categoria`            | texto   | obrigatório                                                                              |
| `quantidadeTotal`      | inteiro | mínimo 1                                                                                 |
| `quantidadeDisponivel` | inteiro | entre 0 e `quantidadeTotal`; controlado pelo sistema, não vem do cliente                 |

Comportamentos:

- `quantidadeEmprestada`: exemplares que estão com usuários (total menos disponível). É
  calculada, não é gravada.
- `temExemplarDisponivel()`: `quantidadeDisponivel > 0`.
- `emprestar()`: diminui `quantidadeDisponivel` em 1. Sem exemplar, lança `BusinessRuleError` (RN04, RN05).
- `devolver()`: aumenta `quantidadeDisponivel` em 1 (RN04). Se nenhum exemplar está emprestado,
  lança `BusinessRuleError`.
- `atualizarDados(dados)`: substitui título, autor, ISBN, categoria e quantidade total (PUT). A
  nova quantidade total não pode ser menor que a de exemplares emprestados (lança
  `BusinessRuleError`), e a disponível é recalculada. Com dados inválidos, nada muda.

### Usuário

| Atributo    | Tipo                   | Regras                                                               |
| ----------- | ---------------------- | -------------------------------------------------------------------- |
| `id`        | inteiro                | gerado pelo banco                                                    |
| `nome`      | texto                  | obrigatório                                                          |
| `matricula` | texto                  | obrigatório, único (RN07)                                            |
| `email`     | texto                  | obrigatório, único (RN07), formato de e-mail; guardado em minúsculas |
| `tipo`      | `ALUNO` ou `PROFESSOR` | obrigatório; define o prazo (RN02)                                   |

Comportamentos:

- `atualizarDados(dados)`: substitui nome, matrícula, e-mail e tipo (PUT), mantendo o id. Com
  dados inválidos, nada muda.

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
5. `livro.emprestar()`: sem exemplar disponível, lança `BusinessRuleError` (RN05); com exemplar,
   tira um do estoque (RN04);
6. cria o empréstimo pelo criador do tipo do usuário, com o prazo da Strategy (RN02);
7. grava empréstimo e estoque juntos.

A data de hoje é lida uma única vez e vale tanto para a RN03 quanto para a data do empréstimo.

## Padrões de projeto

| Padrão                 | Classes                                                                                | Papel                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Strategy (GoF)         | `PrazoDevolucaoStrategy` (contrato), `PrazoAlunoStrategy`, `PrazoProfessorStrategy`    | encapsula o cálculo do prazo; um tipo novo de usuário vira uma classe nova                                     |
| Factory Method (GoF)   | `CriadorEmprestimo` (abstrata), `CriadorEmprestimoAluno`, `CriadorEmprestimoProfessor` | `criar()` monta o empréstimo e chama o factory method `criarPoliticaDePrazo()`, que cada subclasse sobrescreve |
| Singleton (GoF)        | `Database`, em `infrastructure/database`                                               | `Database.getInstance()` devolve sempre o mesmo `PrismaClient`                                                 |
| Repository (DDD/GRASP) | contratos em `domain/repositories`, implementações em `infrastructure/repositories`    | os casos de uso não conhecem o Prisma; nos testes entram implementações falsas                                 |

Como Factory Method e Strategy se encaixam:

```js
// src/domain/factories/CriadorEmprestimo.js (sem os comentários)
class CriadorEmprestimo {
  criar({ usuario, livro, dataEmprestimo }) {
    const politicaDePrazo = this.criarPoliticaDePrazo(); // factory method
    return new Emprestimo({
      usuarioId: usuario.id,
      livroId: livro.id,
      dataEmprestimo,
      dataDevolucaoPrevista: politicaDePrazo.calcularDataPrevista(dataEmprestimo),
      status: StatusEmprestimo.ATIVO,
    });
  }

  criarPoliticaDePrazo() {
    throw new Error('CriadorEmprestimo.criarPoliticaDePrazo() não foi implementado');
  }
}

// src/domain/factories/CriadorEmprestimoAluno.js
class CriadorEmprestimoAluno extends CriadorEmprestimo {
  criarPoliticaDePrazo() {
    return new PrazoAlunoStrategy(); // 7 dias
  }
}
```

`RealizarEmprestimo` recebe pelo construtor um mapa com uma instância de cada criador
(`{ ALUNO: ..., PROFESSOR: ... }`), montado no `container.js`, e escolhe o criador pelo
`usuario.tipo`. Um tipo novo de usuário entra com uma Strategy, um criador e uma linha no mapa,
sem alterar o caso de uso. Um teste do container confere que todo `TipoUsuario` tem um criador.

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

`detalhes` só vem preenchido no 400 da validação de entrada. Cada item diz o campo, onde ele
estava (`body`, `query` ou `params`) e o problema:

```json
{
  "erro": "ValidationError",
  "mensagem": "A requisição tem dados inválidos",
  "detalhes": [
    { "campo": "id", "local": "params", "mensagem": "O id deve ser um número inteiro positivo" },
    { "campo": "quantidadeTotal", "local": "body", "mensagem": "Campo obrigatório" }
  ]
}
```

O `errorHandler` também responde, no mesmo formato, a casos que não passam pelos casos de uso:
JSON malformado no corpo (400), rota inexistente (404) e corpo acima de 100 kB (413).

## Contratos dos repositories

Todos os métodos são assíncronos (retornam `Promise`). Nas buscas, "não encontrado" é `null`, não
erro: quem decide lançar `NotFoundError` é o caso de uso.

| Repository             | Métodos                                                                                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LivroRepository`      | `criar(livro)`, `buscarPorId(id)`, `buscarPorIsbn(isbn)`, `listar({ titulo, autor, categoria })`, `atualizar(livro)`, `remover(id)`                                                                                                     |
| `UsuarioRepository`    | `criar(usuario)`, `buscarPorId(id)`, `buscarPorMatricula(matricula)`, `buscarPorEmail(email)`, `listar({ nome, tipo })`, `atualizar(usuario)`, `remover(id)`                                                                            |
| `EmprestimoRepository` | `buscarPorId(id)`, `listar({ usuarioId, livroId })`, `listarEmAbertoPorUsuario(usuarioId)`, `existePorLivro(livroId)`, `existePorUsuario(usuarioId)`, `registrarEmprestimo(emprestimo, livro)`, `registrarDevolucao(emprestimo, livro)` |

`registrarEmprestimo` e `registrarDevolucao` gravam o empréstimo e o estoque do livro numa única
transação (`prisma.$transaction`), para o estoque não ficar inconsistente se algo falhar no meio.

`listar` não filtra por status: o banco guarda só `ATIVO` e `DEVOLVIDO`, e o `ATRASADO` é
calculado pela entidade (veja as decisões registradas, no fim).

## Casos de uso

Convenção: uma classe por caso de uso, com um único método público `executar(entrada)`. As
dependências chegam pelo construtor, como objeto: `new CriarLivro({ livroRepository })`. A data
atual vem de um `dateProvider` injetado (`{ hoje: () => new Date() }`), para os testes
controlarem o tempo. O `container.js` entrega o relógio do sistema; os testes de integração de
empréstimos entregam um relógio falso e adiantam os dias para ver um empréstimo atrasar.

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

`ListarEmprestimos` e `BuscarEmprestimo` devolvem o status calculado para hoje: um empréstimo
gravado como `ATIVO` sai como `ATRASADO` se a data prevista já passou. O filtro de status da
listagem é aplicado depois desse cálculo.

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

Todos os endpoints podem responder 500 (erro inesperado). Tudo isso está documentado no Swagger
(`/api-docs`), com exemplos de cada resposta. Nas rotas com `:id`, o 400 indica um id que não é
inteiro positivo.

- `POST` responde 201 com o recurso criado e o cabeçalho `Location` (ex.: `/livros/1`).
- `DELETE` responde 204, sem corpo.
- Filtros das listagens, todos opcionais: `GET /livros?titulo=&autor=&categoria=` e
  `GET /usuarios?nome=` procuram um trecho do texto; `GET /usuarios?tipo=` aceita `ALUNO` ou
  `PROFESSOR`; em `GET /emprestimos?status=&usuarioId=&livroId=`, o `status` aceita `ATIVO`,
  `ATRASADO` ou `DEVOLVIDO`, e os ids são inteiros positivos.
- `POST /emprestimos` recebe só `{ "usuarioId": 1, "livroId": 1 }`. Datas, prazo e status são
  calculados pelo sistema.
- `PATCH /emprestimos/:id/devolucao` não tem corpo: registra a devolução com a data de hoje e
  responde 200 com o empréstimo `DEVOLVIDO`.

Exemplo de empréstimo, como sai no `POST /emprestimos` de um aluno:

```json
{
  "id": 1,
  "usuarioId": 1,
  "livroId": 1,
  "dataEmprestimo": "2026-12-10T10:00:00.000Z",
  "dataDevolucaoPrevista": "2026-12-17T10:00:00.000Z",
  "dataDevolucao": null,
  "status": "ATIVO"
}
```

## Validação de entrada

Cada rota passa pelo middleware `validate`, com os schemas Zod de `src/interfaces/validators/`,
antes de chegar ao controller. Os dados já tratados ficam em `req.validado`, porque no Express 5
o `req.query` não pode ser substituído.

| Campo                           | Regra                                                                                                |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| textos obrigatórios             | espaços das pontas removidos; texto vazio é recusado                                                 |
| `isbn`                          | 10 ou 13 dígitos, sem traços; o ISBN-10 pode terminar em X (guardado maiúsculo)                      |
| `quantidadeTotal`               | número inteiro de 1 a 2.147.483.647; `"3"`, em texto, é recusado                                     |
| `email`                         | formato de e-mail; guardado sem espaços e em minúsculas                                              |
| `tipo`                          | `ALUNO` ou `PROFESSOR`                                                                               |
| `:id` nas rotas                 | inteiro de 1 a 2.147.483.647, o maior valor do tipo `Int` no banco                                   |
| `usuarioId`, `livroId` no corpo | número inteiro de 1 a 2.147.483.647; `"1"`, em texto, é recusado                                     |
| filtros de empréstimos          | `status`: `ATIVO`, `ATRASADO` ou `DEVOLVIDO`; `usuarioId` e `livroId`: inteiros positivos            |
| campos desconhecidos            | descartados; `quantidadeDisponivel` e as datas e o status do empréstimo, por exemplo, são do sistema |

As mensagens saem em português (`z.locales.ptBR()`), e um campo que não foi enviado aparece como
"Campo obrigatório".

As entidades também conferem as próprias regras (textos obrigatórios, quantidades, tipo). É uma
segunda barreira: nenhuma entidade inválida é criada, venha o dado do HTTP, do seed ou de um
teste.

## Decisões registradas

- **Prisma 6 fixado** (`^6.19`): desde a v7 a configuração mudou (`prisma.config`, driver adapters)
  e os tutoriais seguem o fluxo da v6. Além disso, `npm i prisma` sem versão instala a tag
  `latest`, que hoje aponta para um 8.0 RC.
- **CommonJS** (`require`): com ESM, o Jest precisa de flag experimental e o `jest.mock` muda.
- **ESLint 10 com `eslint.config.js`** (flat config), no lugar do `.eslintrc.json` da estrutura de
  exemplo do enunciado, que é o formato legado.
- **`ATRASADO` calculado** pela entidade a partir da data prevista, sem rotina agendada. O banco
  guarda só `ATIVO` e `DEVOLVIDO`, e os casos de uso de leitura calculam o status para hoje. Por
  isso o filtro `?status=` é aplicado no caso de uso, depois do cálculo: no banco, um empréstimo
  atrasado ainda está como `ATIVO`. Para o volume de uma biblioteca escolar isso basta; com muitos
  empréstimos, o filtro poderia virar uma consulta por data (`dataDevolucaoPrevista < hoje`).
- **Relógio injetado** (`dateProvider`): nenhum caso de uso chama `new Date()` direto. Os testes
  fixam o dia e adiantam o tempo, sem esperar e sem resultado que muda conforme a hora em que
  rodam.
- **Prazo em dias corridos a partir do momento do empréstimo**: emprestado em 10/12 às 10h, o
  livro de um aluno vence em 17/12 às 10h e só fica atrasado depois disso. A soma é feita em UTC
  (`somarDias`, em `domain/datas.js`), para o horário de verão não mudar a hora.
- **Devolução como `PATCH /emprestimos/:id/devolucao`**: altera parte de um empréstimo que já
  existe (status e data da devolução). Um `DELETE` apagaria o histórico, e um `PUT` exigiria
  mandar o empréstimo inteiro.
- **Erros sem HTTP**: o domínio lança erros semânticos e o `errorHandler` traduz em status code.
- **Empréstimo e devolução atômicos**, dentro do repository (`$transaction`).
- **`app.js` separado de `server.js`**: o Supertest usa a app sem abrir porta.
- **Validação em duas camadas**: o Zod confere a entrada HTTP e devolve mensagens para o cliente;
  as entidades protegem as próprias regras, venha o dado de onde vier.
- **Repositories em memória nos testes das rotas**: a app de verdade (rotas, validação, casos de
  uso e erros) roda sem banco. Para isso valer também com o banco, os mesmos testes de repository
  rodam nas duas versões, em memória e com Prisma, esta num banco SQLite só dos testes
  (`tests/integration/repositories.test.js`).
- **E-mail em minúsculas**: assim a RN07 também barra o mesmo e-mail escrito com maiúsculas.
- **Limitação conhecida, filtros com acento no SQLite**: o `contains` do Prisma vira um `LIKE`
  do SQLite, que só ignora maiúsculas nas letras sem acento. `?titulo=código` acha "Código
  Limpo", mas `?titulo=CÓDIGO` não acha, porque para o SQLite "Ó" e "ó" são letras diferentes. Os
  repositories em memória ignoram maiúsculas também nas letras acentuadas. Para o acervo de uma
  escola isso basta; se virar problema, a busca pode usar uma coluna normalizada.
