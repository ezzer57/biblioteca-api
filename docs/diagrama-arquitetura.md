# Diagrama de arquitetura

> Atualizado na Fase 1. Antes da entrega, conferir contra a estrutura de pastas real e exportar
> em PNG para esta pasta.

## Camadas e dependências

```mermaid
flowchart TB
    cliente(["Cliente HTTP<br/>Postman, Swagger UI"])

    subgraph interfaces["interfaces: Express"]
        direction LR
        routes["routes"] --> middlewares["middlewares<br/>validate (Zod), errorHandler"] --> controllers["controllers"]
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

Regra de dependência: as setas sólidas apontam para quem é chamado. `interfaces` depende de
`application`, que depende de `domain`. A `infrastructure` implementa os contratos definidos no
`domain`, e o `domain` não depende de nenhuma outra camada nem de framework. Só o `container.js`
conhece as classes concretas e faz a ligação entre elas.

## Fluxo de uma requisição: `POST /emprestimos`

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant R as Rota e validate (Zod)
    participant Ct as EmprestimoController
    participant UC as RealizarEmprestimo
    participant Repo as Repositories (contratos)
    participant F as CriadorEmprestimo

    C->>R: POST /emprestimos com usuarioId e livroId
    R->>Ct: corpo validado
    Ct->>UC: executar(usuarioId, livroId)
    UC->>Repo: busca usuário, livro e empréstimos em aberto
    UC->>UC: verifica RN03, RN01 e RN05
    UC->>F: criar(usuario, livro, hoje)
    F-->>UC: empréstimo com o prazo da Strategy (RN02)
    UC->>Repo: registrarEmprestimo (empréstimo e estoque, RN04)
    UC-->>Ct: empréstimo criado
    Ct-->>C: 201 Created
```
