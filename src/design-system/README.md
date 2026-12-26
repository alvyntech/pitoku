# Componentes visuais

Cores, espaços, raios, textos e os componentes que todas as telas usam. Seguem as [convenções da interface](../../docs/design/conventions/interface.md) e a [marca](../../docs/design/branding/README.md). O motivo de não haver biblioteca de estilo está no [ADR 0006](../../docs/adr/0006-estilos-sem-biblioteca.md).

| Arquivo | Para quê |
|---|---|
| `tokens.ts` | Os valores, nos modos claro e escuro |
| `useCores.ts` | As cores do modo atual |
| `useReduzirMovimento.ts` | Diz se é para ficar sem animação, pelo aparelho ou pelos Ajustes. Toda animação consulta |
| `useAnuncioNoIOS.ts` | Faz o VoiceOver ler uma mensagem que surge na tela |
| `Texto` | Todo texto. Escolhe a fonte, o peso e a cor |
| `Botao`, `BotaoDeIcone` | Ações. O de ícone pede um rótulo para o leitor de tela |
| `Cartao` | Agrupa conteúdo |
| `Campo` | Texto digitado, com ajuda e erro |
| `MensagemDeErro` | Um erro por escrito. O `Campo` já usa; fora dele, serve para o que não deu para guardar |
| `ListaDeOpcoes` | Uma escolha, ou várias com `varias` |
| `SeletorDeData` | Um botão que abre o calendário do sistema |
| `Etiqueta` | Uma situação, como “Aguardando resposta” |
| `AvisoComDesfazer` | Confirma o que foi feito e deixa voltar atrás. Sem `aoDesfazer`, só confirma |
| `FolhaInferior` | Conteúdo que sobe por cima da tela |

- Os textos chegam prontos, por propriedade. Eles moram em [`src/locales/`](../locales/README.md).
- Use os tokens. Cor ou tamanho escrito direto na tela fica fora dos testes de contraste e de toque.
- Importe cada ícone do próprio arquivo, `lucide-react-native/icons/<nome>`. O pacote inteiro iria para o app.

## Tela interna

Mostra cada componente em cada estado. Com o build de desenvolvimento aberto:

```bash
npx uri-scheme open pitoku://componentes --android   # ou: --ios
```

Ela não existe na versão de produção: a rota volta ao início, e o código nem entra no bundle.

O modo escolhido ali é o mesmo de Ajustes, e fica guardado no aparelho.

Componente novo ou estado novo entra em [`TelaDeComponentes.tsx`](../features/componentes/TelaDeComponentes.tsx). O teste percorre essa tela e confere contraste, toque e letra grande em tudo o que estiver nela.
