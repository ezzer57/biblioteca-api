# Fluxo de trabalho da dupla

## Antes do primeiro commit

Configure o Git com o **mesmo e-mail da sua conta do GitHub**. Commit feito com outro e-mail não
aparece no seu perfil nem conta como contribuição sua no repositório.

```bash
git config user.name "Seu Nome"
git config user.email "email-da-sua-conta-github@exemplo.com"
```

Abra a pasta no VS Code e instale as extensões recomendadas (ESLint, Prettier e Prisma). O
projeto já está configurado para formatar ao salvar.

## Branches

- A `main` só recebe código por Pull Request.
- Uma branch por tarefa (card do GitHub Projects), com prefixo:
  - `feature/` para funcionalidade (`feature/crud-livro`)
  - `test/` para testes (`test/emprestimo-atraso-tdd`)
  - `docs/` para documentação (`docs/swagger-emprestimos`)
  - `fix/` para correção (`fix/status-devolucao`)

## Commits

- Pequenos e frequentes, com prefixo: `feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`.
  Exemplo: `feat: cria caso de uso CriarLivro`.
- No TDD, um commit por etapa, para a evidência ficar no histórico:
  1. `test: RN03 bloqueia empréstimo de usuário com atraso (vermelho)`
  2. `feat: implementa bloqueio por atraso (verde)`
  3. `refactor: extrai verificação de atraso (refatoração)`

## Pull Requests

1. Antes de abrir: `npm run lint` e `npm test` passando.
2. Abra o PR para a `main`, vincule o card (`Closes #12`) e peça revisão da outra pessoa da dupla.
3. Quem revisa aprova ou pede mudanças, e faz o merge depois de aprovado.
4. Use **Create a merge commit**. O squash junta todos os commits do PR num só e apaga da `main`
   a sequência do TDD.
