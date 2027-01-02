# Componentes visuais

Cores, espaços, raios, textos e os componentes que todas as telas usam. Seguem as [convenções da interface](../../docs/design/conventions/interface.md) e a [marca](../../docs/design/branding/README.md). O motivo de não haver biblioteca de estilo está no [ADR 0006](../../docs/adr/0006-estilos-sem-biblioteca.md).

| Arquivo | Para quê |
|---|---|
| `tokens.ts` | Os valores, nos modos claro e escuro |
| `useColors.ts` | As cores do modo atual |
| `useReduceMotion.ts` | Diz se é para ficar sem animação, pelo aparelho ou pelos Ajustes. Toda animação consulta |
| `useIosAnnouncement.ts` | Faz o VoiceOver ler uma mensagem que surge na tela |
| `AppText` | Todo texto. Escolhe a fonte do aparelho, o peso e a cor |
| `Button`, `IconButton` | Ações. O de ícone pede um rótulo para o leitor de tela |
| `Card` | Agrupa conteúdo |
| `Group` | Junta linhas do mesmo assunto, com um traço entre elas |
| `Row` | Uma linha do `Group`, com ícone, nome e valor. Veja [Linhas](#linhas) |
| `TextField` | Texto digitado, com ajuda e erro |
| `ErrorMessage` | Um erro por escrito. O `TextField` já usa; fora dele, serve para o que não deu para guardar |
| `OptionList` | Uma escolha, ou várias com `multiple` |
| `DatePicker` | Um botão que abre o calendário do sistema |
| `Tag` | Uma situação, como “Aguardando resposta” |
| `UndoNotice` | Confirma o que foi feito e deixa voltar atrás. Sem `onUndo`, só confirma |
| `Sheet` | Conteúdo que sobe por cima da tela |

- Os textos chegam prontos, por propriedade. Eles moram em [`src/locales/`](../locales/README.md).
- Use os tokens. Cor ou tamanho escrito direto na tela fica fora dos testes de contraste e de toque.
- Importe cada ícone do próprio arquivo, `lucide-react-native/icons/<nome>`. O pacote inteiro iria para o app.

## Linhas

O que a linha recebe diz de que tipo ela é:

| Propriedade | A linha |
|---|---|
| `onPress` | Abre algo e mostra a seta. Com `danger`, fica em vermelho |
| `checked` e `onChange` | Liga e desliga, com o interruptor do sistema |
| `children` | Leva outro controle à direita, com nome próprio para o leitor de tela |
| Nenhuma delas | Só informa |

```tsx
<Group>
  <Row icon={Sun} name={texts.theme} value={texts.themes[theme]} onPress={openTheme} />
  <Row name={texts.waiting} checked={waiting} onChange={setWaiting} />
</Group>
```

Com letra grande, o valor e o controle passam para baixo do nome.

## Tela interna

Mostra cada componente em cada estado. Com o build de desenvolvimento aberto:

```bash
npx uri-scheme open pitoku://components --android   # ou: --ios
```

Ela não existe na versão de produção: a rota volta ao início, e o código nem entra no bundle.

O modo escolhido ali é o mesmo de Ajustes, e fica guardado no aparelho.

Componente novo ou estado novo entra em [`ComponentsScreen.tsx`](../features/components/ComponentsScreen.tsx). O teste percorre essa tela e confere contraste, toque e letra grande em tudo o que estiver nela.
