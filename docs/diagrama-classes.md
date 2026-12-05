# Diagrama de classes

> Rascunho da Fase 0, feito a partir de [modelagem.md](modelagem.md). Antes da entrega, conferir
> contra o código (nomes de classes, atributos e métodos) e exportar em PNG para esta pasta.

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
        +temExemplarDisponivel() boolean
        +emprestar() void
        +devolver() void
        +alterarQuantidadeTotal(nova) void
    }

    class Usuario {
        +number id
        +string nome
        +string matricula
        +string email
        +TipoUsuario tipo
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

    LivroRepository <|.. PrismaLivroRepository
    UsuarioRepository <|.. PrismaUsuarioRepository
    EmprestimoRepository <|.. PrismaEmprestimoRepository
```
