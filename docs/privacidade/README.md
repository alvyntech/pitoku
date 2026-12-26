# Privacidade

O que o Pitoku faz com os dados da família e como conferimos isso.

| Documento | O que tem |
|---|---|
| [Avaliação de impacto](avaliacao-de-impacto.md) | Cada dado, onde fica, como sai do aparelho, os riscos e o que falta conferir |
| [Bibliotecas](bibliotecas.md) | O que vai dentro do app e o que cada biblioteca pode fazer com a rede |
| [Política de privacidade](../../site/privacidade/index.html) | O texto para as famílias, publicado em `pitoku.alvyntech.com/privacidade/` |

A política só diz o que o código já faz. Mudou o código, mudam os três documentos no mesmo pull request:

- **Um dado novo ou uma tabela nova:** o mapa da avaliação. Um teste confere as tabelas.
- **Uma biblioteca nova:** a lista de bibliotecas. Um teste acusa a que faltar. As [permissões do Android](bibliotecas.md#permissões-no-android) que o Gradle traz só aparecem no build, e nenhum teste as vê.
- **Um jeito novo de um dado sair do aparelho:** a avaliação e a política. Se for para um servidor, reabre o [ADR 0001](../adr/0001-dados-so-no-aparelho.md).
