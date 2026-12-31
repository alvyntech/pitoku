# Funcionalidades

Uma pasta por funcionalidade, com as telas, os componentes e os hooks só dela. A rota em `app/` apenas exporta a tela:

```tsx
export { TelaHoje as default } from '@/features/hoje/TelaHoje'
```

A moldura das telas vem pronta de [`navegacao/`](navegacao):

| Peça | Para quê |
|---|---|
| `TelaDeAba` | Moldura das quatro abas, com o menu e o título. Uma lista longa entra por `lista`, e não por `children`: dentro de outra rolagem, ela montaria todos os itens de uma vez |
| `TelaEmpilhada` | Moldura do que abre por cima das abas, com o botão de voltar. Use `modal` no que se fecha com X |
| `Rodape` | O que as duas molduras usam em volta do `rodape`: com letra grande, o aviso rola em vez de tomar a tela |
| `useConfirmarSaida` | Pergunta antes de sair com texto não guardado |

## Texto não guardado

Toda tela com campo de texto chama o hook. Ele vale para o botão de voltar, o Voltar do Android e o gesto do iPhone:

```tsx
const liberarSaida = useConfirmarSaida(texto !== textoGuardado)

async function guardar() {
  await registros.guardar(texto)
  liberarSaida()
  router.back()
}
```

O segundo parâmetro roda quando a pessoa escolhe sair sem guardar. O novo registro o usa para apagar o rascunho.

A tela precisa estar empilhada sobre as abas. Formulário em uma `FolhaInferior` se fecha sem trocar de tela: nele, chame `usePerguntaAntesDeSair` no `aoFechar`. Trocar de aba não apaga o que foi escrito.

Rota nova entra também na lista de [`tests/rotas.test.tsx`](../../tests/rotas.test.tsx), que barra telas da fase 2.

## Mostrar registros

`registro/` tem as peças que mais de uma tela usa:

| Peça | Para quê |
|---|---|
| `BotoesDeRegistro` | Os seis tipos, com o número de colunas que a letra permite |
| `LinhaDoRegistro` | Um registro em uma lista. O toque abre `/registro/[id]` |
| `DesenhoDoTipo` | Só o desenho do tipo |

A rota `/novo-registro` recebe `tipo` e `data` quando a pessoa vem de Hoje. Depois de guardar, ela volta para `/` com o id em `guardado`, e Hoje mostra o aviso com Desfazer.

A rota `/registro/[id]/editar` usa o mesmo `FormularioDoRegistro`. Quando algo mudou, ela volta para o registro com `editado`, e ele confirma.

Os campos de cada tipo vêm de `CAMPOS_DO_TIPO`, em `src/domain/registro.ts`. `useRascunho` guarda no banco cifrado o que está sendo escrito.

## O perfil

Todas as rotas ficam dentro de `PortaDoPerfil`, que mostra as boas-vindas enquanto não há perfil. Por isso a tela sempre tem um:

```tsx
const { id, apelido } = usePerfil()
const { registros } = useRepositorios()
const lista = await registros.listar(id)
```

Para mudar o apelido ou o ano, chame `useEditarPerfil()`. As telas abertas mostram o valor novo sem serem refeitas.

Quem troca o diário inteiro, como a cópia, chama `useRecarregarDiario()` no fim: ele lê o perfil de novo e refaz as telas abertas.

## Imports

Importe direto do arquivo, sem `index.ts` que junte tudo. Assim duas pessoas podem trabalhar em funcionalidades diferentes sem mexer nos mesmos arquivos.
