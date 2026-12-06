# Diagrama de classes

> Atualizado na Fase 1 (domínio, repositories e camada HTTP de livros e usuários). Strategy e
> Factory Method entram no código na Fase 2. Antes da entrega, conferir contra o código e exportar
> em PNG para esta pasta.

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

Usuários seguem o mesmo desenho: `UsuarioController` e os casos de uso `CriarUsuario`,
`ListarUsuarios`, `BuscarUsuario`, `AtualizarUsuario` e `RemoverUsuario`. Cada caso de uso recebe
os repositories pelo construtor, montados no `container.js`.
