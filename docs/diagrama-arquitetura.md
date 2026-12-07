# Diagrama de arquitetura

> Atualizado na Fase 3 e conferido contra o código. Os diagramas são escritos em Mermaid, que o
> GitHub desenha direto nesta página; cada um também está em PNG na pasta [imagens](imagens).

## Camadas e dependências

```mermaid
flowchart TB
    cliente(["Cliente HTTP<br/>Postman, Swagger UI"])

    subgraph interfaces["interfaces: Express"]
        direction LR
        routes["routes"] --> middlewares["middlewares<br/>validate (Zod), errorHandler"] --> controllers["controllers"]
        docs["/api-docs<br/>Swagger UI e swagger.json"]
    end

    subgraph application["application"]
        usecases["useCases<br/>CriarLivro, RealizarEmprestimo, ..."]
    end

    subgraph domain["domain: JavaScript puro"]
        direction LR
        entities["entities<br/>Livro, Usuario, Emprestimo"]
        padroes["strategies e factories"]
        contratos["repositories<br/>(contratos)"]
        erros["errors"]
    end

    subgraph infrastructure["infrastructure"]
        direction LR
        prismaRepos["repositories/prisma<br/>PrismaLivroRepository, ..."] --> database["database<br/>Singleton do PrismaClient"]
        memoriaRepos["repositories/memoria<br/>InMemoryLivroRepository, ...<br/>(testes de integração)"]
    end

    sqlite[("SQLite")]
    container{{"container.js<br/>Composition Root"}}

    cliente --> routes
    cliente --> docs
    controllers --> usecases
    usecases --> entities
    usecases --> padroes
    usecases --> contratos
    usecases --> erros
    prismaRepos -. implementa .-> contratos
    memoriaRepos -. implementa .-> contratos
    database --> sqlite
    container -. monta e injeta .-> controllers
    container -. monta e injeta .-> usecases
    container -. monta e injeta .-> prismaRepos
```

PNG: [imagens/arquitetura-camadas.png](imagens/arquitetura-camadas.png)

Regra de dependência: as setas sólidas apontam para quem é chamado. `interfaces` depende de
`application`, que depende de `domain`. A `infrastructure` implementa os contratos definidos no
`domain`, e o `domain` não depende de nenhuma outra camada nem de framework. Só o `container.js`
conhece as classes concretas e faz a ligação entre elas. A documentação em `/api-docs` é
servida pelo `app.js` a partir do `swagger.json`, que `npm run swagger` gera lendo as rotas.

## Fluxo de uma requisição: `POST /emprestimos`

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant R as Rota e validate (Zod)
    participant Ct as EmprestimoController
    participant UC as RealizarEmprestimo
    participant Repo as Repositories (contratos)
    participant L as Livro
    participant F as CriadorEmprestimo
    participant S as PrazoDevolucaoStrategy

    C->>R: POST /emprestimos com usuarioId e livroId
    R->>Ct: corpo validado
    Ct->>UC: executar(usuarioId, livroId)
    UC->>Repo: busca usuário, livro e empréstimos em aberto do usuário
    UC->>UC: verifica RN03 (atraso) e RN01 (limite de 3)
    UC->>L: emprestar()
    L-->>UC: um exemplar a menos (RN05 e RN04)
    UC->>F: criar(usuario, livro, hoje)
    F->>S: calcularDataPrevista(hoje)
    S-->>F: hoje + 7 ou 14 dias (RN02)
    F-->>UC: empréstimo ATIVO
    UC->>Repo: registrarEmprestimo (empréstimo e estoque na mesma transação)
    UC-->>Ct: empréstimo gravado, com id
    Ct-->>C: 201 Created, com o cabeçalho Location
```

PNG: [imagens/arquitetura-fluxo-emprestimo.png](imagens/arquitetura-fluxo-emprestimo.png)

Se uma regra não é cumprida (RN03, RN01 ou RN05), o caso de uso ou o `Livro` lança
`BusinessRuleError` antes de qualquer gravação, e o `errorHandler` responde 422. A Strategy que
calcula o prazo é a que o criador do tipo do usuário escolheu (Factory Method).
