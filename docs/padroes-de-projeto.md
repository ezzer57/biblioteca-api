# Padrões de projeto e princípios

Este documento justifica os padrões usados na Biblioteca API: onde cada um está, que problema
resolve, por que foi escolhido no lugar de uma alternativa mais simples e onde é testado. Os
trechos de código são cópias resumidas dos arquivos indicados.

| Padrão / princípio | Categoria             | Onde                                                                 | Testes                                                                                                                                   |
| ------------------ | --------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Strategy           | GoF comportamental    | [`src/domain/strategies/`](../src/domain/strategies)                 | [`prazos.test.js`](../tests/unit/domain/strategies/prazos.test.js)                                                                       |
| Factory Method     | GoF criacional        | [`src/domain/factories/`](../src/domain/factories)                   | [`criadores.test.js`](../tests/unit/domain/factories/criadores.test.js)                                                                  |
| Singleton          | GoF criacional        | [`Database.js`](../src/infrastructure/database/Database.js)          | [`Database.test.js`](../tests/unit/infrastructure/Database.test.js)                                                                      |
| Repository         | DDD                   | [`src/domain/repositories/`](../src/domain/repositories) (contratos) | [`repositories.test.js`](../tests/unit/domain/repositories.test.js) e os testes de integração                                            |
| GRASP              | atribuição de funções | entidades, criadores, controllers, repositories e `container.js`     | [`Livro.test.js`](../tests/unit/domain/entities/Livro.test.js), [`Emprestimo.test.js`](../tests/unit/domain/entities/Emprestimo.test.js) |
| SOLID              | princípios            | o projeto inteiro (exemplos abaixo)                                  | casos de uso testados com mocks em [`tests/unit/application/`](../tests/unit/application)                                                |

## Strategy: prazo de devolução (RN02)

**Problema.** O prazo de devolução depende do tipo de usuário: 7 dias para aluno e 14 para
professor. A solução mais direta seria um `if (usuario.tipo === 'ALUNO')` no caso de uso que
faz o empréstimo. Isso mistura a regra de prazo com o fluxo do empréstimo, e cada tipo novo de
usuário, ou cada regra nova de prazo, obrigaria a editar e testar de novo esse caso de uso.

**Solução.** O cálculo da data prevista virou um contrato com uma classe por regra:

```js
// src/domain/strategies/PrazoDevolucaoStrategy.js
class PrazoDevolucaoStrategy {
  calcularDataPrevista(dataEmprestimo) {
    throw new Error('PrazoDevolucaoStrategy.calcularDataPrevista() não foi implementado');
  }
}

// src/domain/strategies/PrazoProfessorStrategy.js
const PRAZO_EM_DIAS = 14;

class PrazoProfessorStrategy extends PrazoDevolucaoStrategy {
  calcularDataPrevista(dataEmprestimo) {
    return somarDias(dataEmprestimo, PRAZO_EM_DIAS);
  }
}
```

**Por que Strategy.** O que muda entre os tipos de usuário é um algoritmo com a mesma entrada
e a mesma saída (data do empréstimo para data prevista). Strategy isola exatamente essa
variação: quem usa o prazo conhece só o contrato, e cada regra é testada sozinha.

**Alternativa considerada.** Uma tabela `{ ALUNO: 7, PROFESSOR: 14 }` atenderia a regra de
hoje com menos código, mas só enquanto as regras diferirem por um número. Uma regra como
"contar só dias úteis" ou "prazo maior nas férias" não cabe numa tabela, e com Strategy ela
entra como uma classe nova, sem mexer em quem usa. O custo é ter mais classes pequenas.

**Testes.** [`prazos.test.js`](../tests/unit/domain/strategies/prazos.test.js) confere os 7 e
14 dias, a virada de mês e de ano, que a data do empréstimo não é alterada e que o contrato
sozinho não calcula nada.

## Factory Method: criação de empréstimos

**Problema.** Um empréstimo novo precisa sair válido: com usuário, livro, data, status `ATIVO`
e a devolução prevista calculada pela política de prazo certa. Se o caso de uso
`RealizarEmprestimo` montasse o empréstimo, ele precisaria conhecer todas as estratégias
concretas e escolher entre elas, voltando ao `if` por tipo.

**Solução.** `CriadorEmprestimo.criar()` monta o empréstimo, e o único passo que muda de um
tipo para outro, escolher a política de prazo, fica no factory method
`criarPoliticaDePrazo()`, que cada subclasse sobrescreve:

```js
// src/domain/factories/CriadorEmprestimo.js
class CriadorEmprestimo {
  criar({ usuario, livro, dataEmprestimo }) {
    const politicaDePrazo = this.criarPoliticaDePrazo();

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
    return new PrazoAlunoStrategy();
  }
}
```

O `container.js` entrega ao caso de uso um criador por tipo de usuário, e o caso de uso pega o
do tipo do usuário, sem `if`:

```js
// src/container.js
function criarCriadoresDeEmprestimo() {
  return {
    [TipoUsuario.ALUNO]: new CriadorEmprestimoAluno(),
    [TipoUsuario.PROFESSOR]: new CriadorEmprestimoProfessor(),
  };
}

// src/application/useCases/emprestimos/RealizarEmprestimo.js
const emprestimo = this.#criadorPara(usuario).criar({ usuario, livro, dataEmprestimo: hoje });
```

**Por que Factory Method.** Ele separa o que todo empréstimo tem em comum (o corpo de `criar()`)
do que muda por tipo (a política). `criar()` não conhece nenhuma política concreta, e
`RealizarEmprestimo` não conhece nenhum criador concreto. Os dois padrões se completam: o
Factory Method decide **qual** Strategy usar, e a Strategy faz o **cálculo**.

**Alternativa considerada.** Uma fábrica simples, uma função com `switch (tipo)`, também
centralizaria a criação, mas cada tipo novo exigiria editar o `switch`. Com o Factory Method,
um tipo novo entra assim: um valor novo em
[`TipoUsuario`](../src/domain/entities/TipoUsuario.js) (validação, entidade e Swagger leem os
tipos de lá), uma Strategy, um criador e uma linha no `container.js`. `RealizarEmprestimo` não
muda.

**Testes.** [`criadores.test.js`](../tests/unit/domain/factories/criadores.test.js) confere o
prazo de cada criador e, com um criador de teste que devolve uma política qualquer, que
`criar()` usa a política do factory method sem conhecer as concretas.

## Singleton: conexão com o banco

**Problema.** Cada `new PrismaClient()` cria o próprio pool de conexões e o próprio motor de
consultas. Se cada repository criasse o seu, a aplicação gastaria recursos à toa e, no SQLite,
várias conexões disputariam o mesmo arquivo de banco.

**Solução.** A classe `Database` guarda a instância num campo estático privado e
`getInstance()` devolve sempre a mesma, criada só no primeiro uso:

```js
// src/infrastructure/database/Database.js
class Database {
  static #instancia = null;

  static getInstance() {
    if (!Database.#instancia) {
      Database.#instancia = new PrismaClient();
    }
    return Database.#instancia;
  }

  static async desconectar() {
    if (Database.#instancia) {
      await Database.#instancia.$disconnect();
      Database.#instancia = null;
    }
  }
}
```

**Cuidado com o lado ruim do Singleton.** Um Singleton é um estado global, e chamar
`Database.getInstance()` de qualquer lugar esconderia dependências e dificultaria os testes.
Por isso só o `container.js` chama `getInstance()`: os repositories recebem o cliente pelo
construtor (`new PrismaLivroRepository(prisma)`) e não sabem que ele é único.

**Testes.** [`Database.test.js`](../tests/unit/infrastructure/Database.test.js) confere que
`getInstance()` devolve sempre o mesmo cliente e que, depois de `desconectar()`, a próxima
chamada cria outro.

## Repository: acesso a dados

**Problema.** Os casos de uso precisam ler e gravar livros, usuários e empréstimos. Se usassem
o Prisma direto, as regras de negócio ficariam presas ao banco, e testar uma regra exigiria um
banco de verdade.

**Solução.** Cada agregado tem um contrato no domínio, e a infraestrutura tem duas
implementações de cada: com Prisma (a API de verdade) e em memória (testes de integração).
JavaScript não tem interfaces, então o contrato é uma classe base cujos métodos falham alto se
uma implementação esquecer algum:

```js
// src/domain/repositories/LivroRepository.js
class LivroRepository {
  /** @param {number} id @returns {Promise<Livro|null>} */
  async buscarPorId(id) {
    throw new Error('LivroRepository.buscarPorId() não foi implementado');
  }
  // criar, buscarPorIsbn, listar, atualizar, remover...
}
```

O contrato também combina comportamento: buscas devolvem `null` quando não acham nada, e quem
decide lançar `NotFoundError` é o caso de uso. O `EmprestimoRepository` grava o empréstimo
junto com o estoque do livro (`registrarEmprestimo(emprestimo, livro)`), numa transação no
Prisma, para os dois nunca ficarem diferentes.

**Por que Repository.** Os casos de uso dependem do contrato, e o `container.js` escolhe a
implementação. Os testes de integração sobem a API inteira com os repositories em memória, sem
banco, e os testes unitários dos casos de uso trocam o repository por `jest.fn()`. Trocar o
SQLite por outro banco exigiria uma implementação nova, sem mexer nas regras.

**Testes.** [`repositories.test.js`](../tests/unit/domain/repositories.test.js) confere que as
duas implementações de cada contrato estendem a classe base e implementam todos os métodos.
Os testes de integração exercitam o contrato pela API inteira, com os repositories em memória.

## GRASP

| Princípio            | Onde                                                                                             | Como aparece                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Information Expert   | [`Livro`](../src/domain/entities/Livro.js), [`Emprestimo`](../src/domain/entities/Emprestimo.js) | Quem tem a informação aplica a regra: `Livro.emprestar()` controla o estoque (RN04, RN05) e `Emprestimo.estaAtrasado(hoje)` compara as próprias datas.         |
| Creator              | [`CriadorEmprestimo`](../src/domain/factories/CriadorEmprestimo.js)                              | Quem cria o empréstimo é quem tem os dados para inicializá-lo (usuário, livro, data e a política de prazo).                                                    |
| Controller           | [`src/interfaces/controllers/`](../src/interfaces/controllers)                                   | Recebem os eventos do sistema (requisições HTTP) e delegam ao caso de uso, sem regra de negócio.                                                               |
| Low Coupling         | [`container.js`](../src/container.js)                                                            | Cada classe recebe as dependências pelo construtor e conhece só contratos. O domínio não depende de nenhuma outra camada.                                      |
| High Cohesion        | [`src/application/useCases/`](../src/application/useCases)                                       | Uma classe por caso de uso; validação nos validators, tradução de erros no `errorHandler`.                                                                     |
| Polymorphism         | strategies e criadores                                                                           | Cada tipo de usuário tem a sua política de prazo e o seu criador; não existe `if` ou `switch` por tipo.                                                        |
| Pure Fabrication     | repositories, `container.js`, o relógio (`dateProvider`)                                         | Classes que não são conceitos do negócio, criadas para manter o domínio coeso e desacoplado.                                                                   |
| Indirection          | contratos dos repositories, `dateProvider`                                                       | Ficam entre os casos de uso e o que é externo: o banco e o relógio do sistema. Os testes trocam o relógio por um falso e "adiantam os dias" para ver o atraso. |
| Protected Variations | banco, relógio e regras de prazo                                                                 | O que pode mudar fica atrás de um contrato estável: trocar o banco, o relógio ou a regra de prazo não afeta os casos de uso.                                   |

O Information Expert é o que evita um domínio anêmico. O status `ATRASADO`, por exemplo, não
é gravado por uma rotina agendada: o empréstimo calcula na hora a partir das próprias datas.

```js
// src/domain/entities/Emprestimo.js
estaAtrasado(hoje) {
  return this.estaEmAberto() && hoje > this.dataDevolucaoPrevista;
}

// src/domain/entities/Livro.js
emprestar() {
  if (!this.temExemplarDisponivel()) {
    throw new BusinessRuleError(`O livro "${this.titulo}" não tem exemplares disponíveis`);
  }
  this.quantidadeDisponivel -= 1;
}
```

## SOLID

**S, responsabilidade única.** Cada peça tem um motivo para mudar: um caso de uso por classe
(`CriarLivro`, `RealizarEmprestimo`...); os controllers só traduzem HTTP; o middleware
`validate` só valida a entrada com Zod; o `errorHandler` só transforma erros na resposta
padrão `{ erro, mensagem, detalhes }`.

**O, aberto/fechado.** Um tipo novo de usuário entra com uma Strategy e um criador novos, sem
editar `RealizarEmprestimo`. No `errorHandler`, um erro de domínio novo entra como uma linha na
tabela que liga erro e status HTTP:

```js
// src/interfaces/middlewares/errorHandler.js
const STATUS_POR_ERRO = [
  [ValidationError, 400],
  [NotFoundError, 404],
  [ConflictError, 409],
  [BusinessRuleError, 422],
];
```

**L, substituição de Liskov.** As implementações com Prisma e em memória são trocáveis para os
casos de uso: seguem o mesmo contrato, inclusive no comportamento (devolver `null` quando não
acham). Os testes de integração rodam a API de verdade com os repositories em memória. Da
mesma forma, qualquer Strategy de prazo serve a qualquer criador.

**I, segregação de interfaces.** Há um contrato por agregado (`LivroRepository`,
`UsuarioRepository`, `EmprestimoRepository`) em vez de um repositório genérico com tudo. Cada
caso de uso recebe só o que usa: `ListarLivros` recebe só o `livroRepository`; `RemoverLivro`
recebe também o `emprestimoRepository`, porque precisa saber se o livro tem empréstimos
(RN08).

**D, inversão de dependência.** Os casos de uso dependem de abstrações (os contratos e o
`dateProvider`) recebidas pelo construtor. O [`container.js`](../src/container.js) é o
Composition Root, o único lugar que conhece as classes concretas:

```js
// src/container.js
function buildContainer({
  repositories = criarRepositoriesPrisma(),
  dateProvider = relogioDoSistema,
} = {}) {
  // ... new RealizarEmprestimo({ usuarioRepository, livroRepository, emprestimoRepository,
  //       criadores: criarCriadoresDeEmprestimo(), dateProvider })
}
```

Os testes usam essa mesma porta: `buildContainer({ repositories: criarRepositoriesEmMemoria(),
dateProvider: { hoje: () => hoje } })` monta a aplicação inteira sem banco e com o dia que o
teste escolher.

## Clean Architecture e DDD

As camadas e a regra de dependência estão no
[diagrama de arquitetura](diagrama-arquitetura.md): `interfaces` depende de `application`, que
depende de `domain`; a `infrastructure` implementa os contratos do `domain`; e o `domain` é
JavaScript puro, sem Express, Prisma ou Zod. Do DDD, o projeto usa entidades com comportamento
(não só dados), erros de domínio (`NotFoundError`, `ConflictError`, `BusinessRuleError`),
repositories por agregado e a linguagem do negócio no código: empréstimo, devolução, exemplar,
prazo. As classes e as relações entre elas estão no [diagrama de classes](diagrama-classes.md).
