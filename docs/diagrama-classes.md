# Diagrama de classes

> Atualizado na Fase 3 e conferido contra o código. Os diagramas são escritos em Mermaid, que o
> GitHub desenha direto nesta página; cada um também está em PNG na pasta [imagens](imagens).

## Domínio

```mermaid
classDiagram
    class Livro {
        +number id
        +string titulo
        +string autor
        +string isbn
        +string categoria
        +number quantidadeTotal
        +number quantidadeDisponivel
        +number quantidadeEmprestada
        +temExemplarDisponivel() boolean
        +emprestar() void
        +devolver() void
        +atualizarDados(dados) void
    }

    class Usuario {
        +number id
        +string nome
        +string matricula
        +string email
        +TipoUsuario tipo
        +atualizarDados(dados) void
    }

    class Emprestimo {
        +number id
        +number livroId
        +number usuarioId
        +Date dataEmprestimo
        +Date dataDevolucaoPrevista
        +Date dataDevolucao
        +StatusEmprestimo status
        +estaEmAberto() boolean
        +estaAtrasado(hoje) boolean
        +atualizarStatus(hoje) void
        +devolver(hoje) void
    }

    class TipoUsuario {
        <<enumeration>>
        ALUNO
        PROFESSOR
    }

    class StatusEmprestimo {
        <<enumeration>>
        ATIVO
        DEVOLVIDO
        ATRASADO
    }

    Usuario "1" --> "0..*" Emprestimo : realiza
    Livro "1" --> "0..*" Emprestimo : emprestado em
    Usuario --> TipoUsuario
    Emprestimo --> StatusEmprestimo
```

PNG: [imagens/classes-dominio.png](imagens/classes-dominio.png)

`quantidadeEmprestada` é calculada (total menos disponível) e não é gravada no banco.

## Padrões de projeto

```mermaid
classDiagram
    class PrazoDevolucaoStrategy {
        <<interface>>
        +calcularDataPrevista(dataEmprestimo) Date
    }
    class PrazoAlunoStrategy {
        +calcularDataPrevista(dataEmprestimo) Date
    }
    class PrazoProfessorStrategy {
        +calcularDataPrevista(dataEmprestimo) Date
    }

    class CriadorEmprestimo {
        <<abstract>>
        +criar(usuario, livro, dataEmprestimo) Emprestimo
        #criarPoliticaDePrazo() PrazoDevolucaoStrategy
    }
    class CriadorEmprestimoAluno {
        #criarPoliticaDePrazo() PrazoDevolucaoStrategy
    }
    class CriadorEmprestimoProfessor {
        #criarPoliticaDePrazo() PrazoDevolucaoStrategy
    }

    class Database {
        <<singleton>>
        -PrismaClient instancia$
        +getInstance()$ PrismaClient
        +desconectar()$ void
    }

    PrazoDevolucaoStrategy <|.. PrazoAlunoStrategy
    PrazoDevolucaoStrategy <|.. PrazoProfessorStrategy
    CriadorEmprestimo <|-- CriadorEmprestimoAluno
    CriadorEmprestimo <|-- CriadorEmprestimoProfessor
    CriadorEmprestimoAluno ..> PrazoAlunoStrategy : cria
    CriadorEmprestimoProfessor ..> PrazoProfessorStrategy : cria
    CriadorEmprestimo ..> Emprestimo : cria
```

PNG: [imagens/classes-padroes.png](imagens/classes-padroes.png)

## Contratos dos repositories

```mermaid
classDiagram
    class LivroRepository {
        <<interface>>
        +criar(livro) Livro
        +buscarPorId(id) Livro
        +buscarPorIsbn(isbn) Livro
        +listar(filtros) Livro[]
        +atualizar(livro) Livro
        +remover(id) void
    }
    class UsuarioRepository {
        <<interface>>
        +criar(usuario) Usuario
        +buscarPorId(id) Usuario
        +buscarPorMatricula(matricula) Usuario
        +buscarPorEmail(email) Usuario
        +listar(filtros) Usuario[]
        +atualizar(usuario) Usuario
        +remover(id) void
    }
    class EmprestimoRepository {
        <<interface>>
        +buscarPorId(id) Emprestimo
        +listar(filtros) Emprestimo[]
        +listarEmAbertoPorUsuario(usuarioId) Emprestimo[]
        +existePorLivro(livroId) boolean
        +existePorUsuario(usuarioId) boolean
        +registrarEmprestimo(emprestimo, livro) Emprestimo
        +registrarDevolucao(emprestimo, livro) Emprestimo
    }
    class PrismaLivroRepository
    class PrismaUsuarioRepository
    class PrismaEmprestimoRepository
    class InMemoryLivroRepository
    class InMemoryUsuarioRepository
    class InMemoryEmprestimoRepository

    LivroRepository <|.. PrismaLivroRepository
    UsuarioRepository <|.. PrismaUsuarioRepository
    EmprestimoRepository <|.. PrismaEmprestimoRepository
    LivroRepository <|.. InMemoryLivroRepository
    UsuarioRepository <|.. InMemoryUsuarioRepository
    EmprestimoRepository <|.. InMemoryEmprestimoRepository
```

PNG: [imagens/classes-repositories.png](imagens/classes-repositories.png)

As versões `Prisma*` gravam no SQLite e são as usadas pela API. As `InMemory*` guardam os dados
em memória e servem aos testes de integração. As duas cumprem o mesmo contrato, então os casos de
uso funcionam com qualquer uma (Liskov).

## Camada HTTP e casos de uso (livros)

```mermaid
classDiagram
    class LivroController {
        +listar(req, res)
        +buscar(req, res)
        +criar(req, res)
        +atualizar(req, res)
        +remover(req, res)
    }
    class LivroRepository {
        <<interface>>
    }
    class EmprestimoRepository {
        <<interface>>
    }

    CriarLivro : +executar(entrada) Livro
    ListarLivros : +executar(filtros) Livro[]
    BuscarLivro : +executar(entrada) Livro
    AtualizarLivro : +executar(entrada) Livro
    RemoverLivro : +executar(entrada) void

    LivroController --> CriarLivro
    LivroController --> ListarLivros
    LivroController --> BuscarLivro
    LivroController --> AtualizarLivro
    LivroController --> RemoverLivro
    CriarLivro --> LivroRepository
    ListarLivros --> LivroRepository
    BuscarLivro --> LivroRepository
    AtualizarLivro --> LivroRepository
    RemoverLivro --> LivroRepository
    RemoverLivro --> EmprestimoRepository : RN08
```

PNG: [imagens/classes-http-livros.png](imagens/classes-http-livros.png)

Usuários seguem o mesmo desenho: `UsuarioController` e os casos de uso `CriarUsuario`,
`ListarUsuarios`, `BuscarUsuario`, `AtualizarUsuario` e `RemoverUsuario`. Cada caso de uso recebe
os repositories pelo construtor, montados no `container.js`.

## Camada HTTP e casos de uso (empréstimos)

```mermaid
classDiagram
    class EmprestimoController {
        +realizar(req, res)
        +devolver(req, res)
        +listar(req, res)
        +buscar(req, res)
    }
    class RealizarEmprestimo {
        -criadores
        +executar(entrada) Emprestimo
    }
    class DevolverEmprestimo {
        +executar(entrada) Emprestimo
    }
    class ListarEmprestimos {
        +executar(filtros) Emprestimo[]
    }
    class BuscarEmprestimo {
        +executar(entrada) Emprestimo
    }
    class CriadorEmprestimo {
        <<abstract>>
        +criar(usuario, livro, dataEmprestimo) Emprestimo
    }
    class DateProvider {
        <<interface>>
        +hoje() Date
    }
    class UsuarioRepository {
        <<interface>>
    }
    class LivroRepository {
        <<interface>>
    }
    class EmprestimoRepository {
        <<interface>>
    }

    EmprestimoController --> RealizarEmprestimo
    EmprestimoController --> DevolverEmprestimo
    EmprestimoController --> ListarEmprestimos
    EmprestimoController --> BuscarEmprestimo
    RealizarEmprestimo --> "1..*" CriadorEmprestimo : um por tipo de usuário
    RealizarEmprestimo --> UsuarioRepository
    RealizarEmprestimo --> LivroRepository
    RealizarEmprestimo --> EmprestimoRepository
    DevolverEmprestimo --> LivroRepository
    DevolverEmprestimo --> EmprestimoRepository
    ListarEmprestimos --> EmprestimoRepository
    BuscarEmprestimo --> EmprestimoRepository
    RealizarEmprestimo ..> DateProvider
    DevolverEmprestimo ..> DateProvider
    ListarEmprestimos ..> DateProvider
    BuscarEmprestimo ..> DateProvider
```

PNG: [imagens/classes-http-emprestimos.png](imagens/classes-http-emprestimos.png)

`DateProvider` é o relógio injetado, um objeto com o método `hoje()`. O `container.js` entrega o
relógio do sistema e os testes, um relógio falso. As regras ficam nas entidades e no caso de uso:
`Livro.emprestar()` e `Livro.devolver()` cuidam do estoque (RN04 e RN05), `Emprestimo.devolver()`
barra a segunda devolução (RN06), e `RealizarEmprestimo` confere atraso e limite (RN03 e RN01).
