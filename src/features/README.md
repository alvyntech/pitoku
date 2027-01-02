# Funcionalidades

Uma pasta por funcionalidade, com as telas, os componentes e os hooks só dela. A rota em `app/` apenas exporta a tela:

```tsx
export { TodayScreen as default } from '@/features/today/TodayScreen'
```

O cabeçalho é o do sistema. O que vai embaixo dele vem pronto de [`navigation/`](navigation):

| Peça | Para quê |
|---|---|
| `Screen` | O título e a área que rola de toda tela. Uma lista longa entra por `list`, e não por `children`: dentro de outra rolagem, ela montaria todos os itens de uma vez |
| `TabActions` | Ajustes e **Registrar** no alto das quatro abas. A ação que só uma tela tem entra por `action` e fica antes deles |
| `CloseButton` | O **Fechar** de uma rota `modal`. As outras telas usam o botão de voltar do sistema |
| `HeaderButtons` | Os botões de um lado do cabeçalho: os do sistema no iPhone e `IconButton` no Android |
| `TabsLayout` | A barra de abas do sistema. Os nomes dos ícones ficam em `tabs.ts` |
| `useStackOptions` | O que a pilha do app e a de cada aba têm em comum |
| `Footer` | O que `Screen` usa em volta do `footer`: com letra grande, o aviso rola em vez de tomar a tela. No iPhone, ele para antes da barra de abas |
| `useConfirmLeave` | Pergunta antes de sair com texto não guardado |

```tsx
<Screen title={texts.title} header={<TabActions />} footer={notice}>
  …
</Screen>
```

O título só encolhe se a área que rola for a primeira view nativa da tela. `Screen` já garante isso: o que precisa ficar fixo vai em `footer`, depois dela, e nunca antes.

## Onde fica cada rota

| Pasta | Abre |
|---|---|
| `app/(tabs)/(today)/` e as outras três | A primeira tela de cada aba |
| `app/(tabs)/(today,diary,plan,meeting)/` | Dentro da aba em que a pessoa está, e a barra continua à vista. É o lugar do que só se lê ou se escolhe, como Ajustes e Ajuda |
| `app/` | Por cima das abas. É o lugar de quem tem texto a guardar. Passe `overTabs` ao `Screen`, que deixa livre a margem de baixo |

As quatro abas são montadas ao abrir o app, mesmo as que ninguém visitou. Uma leitura demorada do banco espera a aba abrir, com `useFocusEffect`.

Cada aba tem a própria pilha. Por isso, para levar a pessoa a outra aba, use `router.dismissTo`: `navigate` abriria a tela por cima do que ficou aberto lá.

Quem chega por um link direto encontra a aba embaixo ao voltar. Isso vem do `anchor` nos três `_layout.tsx`. Um link para Ajustes ou Ajuda abre na aba Diário, a primeira em ordem alfabética.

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

A rota precisa ficar fora de `(tabs)`. Formulário em uma `Sheet` se fecha sem trocar de tela: nele, chame `useAskBeforeLeaving` no `onClose`. Trocar de aba não apaga o que foi escrito.

Rota nova entra também na lista de [`tests/routes.test.tsx`](../../tests/routes.test.tsx), que barra telas da fase 2.

## Mostrar registros

`entry/` tem as peças que mais de uma tela usa:

| Peça | Para quê |
|---|---|
| `EntryButtons` | Os seis tipos, com o número de colunas que a letra permite |
| `EntryRow` | Um registro em uma lista. O toque abre `/entry/[id]` |
| `TypeImage` | Só o desenho do tipo |

A rota `/new-entry` recebe `type` e `date` quando a pessoa vem de Hoje. Depois de guardar, ela volta para `/` com o id em `saved`, e Hoje mostra o aviso com Desfazer.

A rota `/entry/[id]/edit` usa o mesmo `EntryForm`. Quando algo mudou, ela volta para o registro com `edited`, e ele confirma.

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
