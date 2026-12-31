# Privacidade

O que o Pitoku faz com os dados da família e como conferimos isso.

| Documento | O que tem |
|---|---|
| [Avaliação de impacto](avaliacao-de-impacto.md) | Cada dado, onde fica, como sai do aparelho, os riscos e o que falta conferir |
| [Bibliotecas](bibliotecas.md) | O que vai dentro do app e o que cada biblioteca pode fazer com a rede |
| [Política de privacidade](../../site/privacidade/index.html) | O texto para as famílias. O endereço será `pitoku.alvyntech.com/privacidade/`, mas a página **ainda não está no ar** e responde 404 ([#40](https://github.com/alvyntech/pitoku/issues/40)) |

A tela **Sobre o Pitoku** resume a política dentro do app, em [`sobre.ts`](../../src/locales/pt-BR/sobre.ts). As duas só dizem o que o código já faz. Mudou o código, mudam os três documentos e a tela no mesmo pull request:

- **Um dado novo, em uma tabela ou uma coluna:** o mapa da avaliação e a lista da política. Um teste confere cada coluna nas duas.
- **Uma biblioteca nova:** a lista de bibliotecas. Um teste acusa a que faltar. Rode também `npm run licencas`. As [permissões do Android](bibliotecas.md#permissões-no-android) que o Gradle traz só aparecem no build, e nenhum teste as vê.
- **Um jeito novo de um dado sair do aparelho:** a avaliação, a política e a tela Sobre. Se for para um servidor, reabre o [ADR 0001](../adr/0001-dados-so-no-aparelho.md).
