# Funcionalidades

Uma pasta por funcionalidade, com as telas, os componentes e os hooks só dela. A rota em `app/` apenas exporta a tela:

```tsx
export { TodayScreen as default } from '@/features/today/TodayScreen'
```

A moldura das telas vem pronta de [`navigation/`](navigation):

| Peça | Para quê |
|---|---|
| `TabScreen` | Moldura das quatro abas, com o menu e o título. Uma lista longa entra por `list`, e não por `children`: dentro de outra rolagem, ela montaria todos os itens de uma vez |
| `StackScreen` | Moldura do que abre por cima das abas, com o botão de voltar. Use `modal` no que se fecha com X |
| `Footer` | O que as duas molduras usam em volta do `footer`: com letra grande, o aviso rola em vez de tomar a tela |
| `useConfirmLeave` | Pergunta antes de sair com texto não guardado |

## Texto não guardado

Toda tela com campo de texto chama o hook. Ele vale para o botão de voltar, o Voltar do Android e o gesto do iPhone:

```tsx
const allowLeave = useConfirmLeave(text !== savedText)

async function save() {
  await entries.save(text)
  allowLeave()
  router.back()
}
```

O segundo parâmetro roda quando a pessoa escolhe sair sem guardar. O novo registro o usa para apagar o rascunho.

A tela precisa estar empilhada sobre as abas. Formulário em uma `Sheet` se fecha sem trocar de tela: nele, chame `useAskBeforeLeaving` no `onClose`. Trocar de aba não apaga o que foi escrito.

Rota nova entra também na lista de [`tests/rotas.test.tsx`](../../tests/rotas.test.tsx), que barra telas da fase 2.

## Mostrar registros

`entry/` tem as peças que mais de uma tela usa:

| Peça | Para quê |
|---|---|
| `EntryButtons` | Os seis tipos, com o número de colunas que a letra permite |
| `EntryRow` | Um registro em uma lista. O toque abre `/registro/[id]` |
| `TypeImage` | Só o desenho do tipo |

A rota `/novo-registro` recebe `tipo` e `data` quando a pessoa vem de Hoje. Depois de guardar, ela volta para `/` com o id em `saved`, e Hoje mostra o aviso com Desfazer.

A rota `/registro/[id]/editar` usa o mesmo `EntryForm`. Quando algo mudou, ela volta para o registro com `edited`, e ele confirma.

Os campos de cada tipo vêm de `FIELDS_BY_TYPE`, em `src/domain/entry.ts`. `useDraft` guarda no banco cifrado o que está sendo escrito.

## O perfil

Todas as rotas ficam dentro de `ProfileGate`, que mostra as boas-vindas enquanto não há perfil. Por isso a tela sempre tem um:

```tsx
const { id, nickname } = useProfile()
const { entries } = useRepositories()
const list = await entries.list(id)
```

Para mudar o apelido ou o ano, chame `useEditProfile()`. As telas abertas mostram o valor novo sem serem refeitas.

Quem troca o diário inteiro, como a cópia, chama `useReloadDiary()` no fim: ele lê o perfil de novo e refaz as telas abertas.

## Imports

Importe direto do arquivo, sem `index.ts` que junte tudo. Assim duas pessoas podem trabalhar em funcionalidades diferentes sem mexer nos mesmos arquivos.
