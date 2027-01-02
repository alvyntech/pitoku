# Privacidade

O que o Pitoku faz com os dados da família e como conferimos isso.

| Documento | O que tem |
|---|---|
| [Avaliação de impacto](avaliacao-de-impacto.md) | Cada dado, onde fica, como sai do aparelho, os riscos e o que falta conferir |
| [Bibliotecas](bibliotecas.md) | O que vai dentro do app e o que cada biblioteca pode fazer com a rede |
| [Política de privacidade](../../site/privacidade/index.html) | O texto para as famílias. Está no ar em <https://pitoku.alvyntech.com/privacidade/> desde 31/12/2026, ainda sem revisão jurídica ([#41](https://github.com/alvyntech/pitoku/issues/41)). Mudou o texto, [publique o site](../../site/README.md#publicar) |

A tela **Sobre o Pitoku** resume a política dentro do app, em [`about.ts`](../../src/locales/pt-BR/about.ts). As duas só dizem o que o código já faz. Mudou o código, mudam os três documentos e a tela no mesmo pull request:

- **Um dado novo, em uma tabela ou uma coluna:** o mapa da avaliação e a lista da política. Um teste confere cada coluna nas duas.
- **Uma biblioteca nova:** a lista de bibliotecas. Um teste acusa a que faltar. Rode também `npm run licenses`. Se ela trouxer um [motivo novo para a Apple](bibliotecas.md#motivos-declarados-no-iphone), outro teste acusa. As [permissões do Android](bibliotecas.md#permissões-no-android) que o Gradle traz só aparecem no build, e nenhum teste as vê.
- **Um jeito novo de um dado sair do aparelho:** a avaliação, a política e a tela Sobre. Se for para um servidor, reabre o [ADR 0001](../adr/0001-dados-so-no-aparelho.md).
