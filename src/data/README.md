# Dados

O banco cifrado, as migrações, os repositórios, a cópia, o apagar tudo e a aparência escolhida. É a única pasta que toca no banco. Pode usar os tipos de `src/domain/` e não importa de `src/features/` nem de `app/`.

O banco só é aberto por `abrirBanco()`, em `banco/banco.ts`, que confere a cifra e a chave antes e depois aplica as migrações. O que acontece quando algo falta está no [ADR 0005](../../docs/adr/0005-chave-e-backup-do-banco.md).

## Ler e guardar

As telas usam `useRepositorios()`, de `src/features/banco/useRepositorios.ts`:

```ts
const { registros } = useRepositorios()
await registros.criar(perfilId, { tipo: 'dia_completo', data: '2026-03-02' })
```

- Os dados passam pelas regras de `src/domain/` antes de entrar. O que não pode ser guardado dá `DadosInvalidos`, com o nome do campo.
- Toda escrita passa por `emTransacao()`, em `banco/conexao.ts`. Uma escrita fora dela pode ser desfeita junto com outra.
- O registro que ainda está sendo escrito fica em `rascunhos`, também no banco cifrado. `registros.criar(perfilId, dados, { doRascunho: true })` guarda e tira o rascunho juntos.
- `registros.editar()` guarda sozinho a versão anterior.
- `registros.apagar()` tira o registro e as versões do banco na hora e devolve o que saiu. Para desfazer, passe isso a `registros.devolver()`. Não guarde em outro lugar: quem apaga espera que não fique nada.

## A cópia cifrada

Em `copia/`. O formato do arquivo e o motivo de cada escolha estão no [ADR 0008](../../docs/adr/0008-formato-da-copia-cifrada.md).

| Função | O que faz |
|---|---|
| `criarCopia()` | Lê o banco inteiro e devolve o arquivo `.pitoku` |
| `abrirCopia()` | Abre e confere tudo em um banco na memória. Não toca no diário |
| `trocarDiario()` | Troca o diário pelo da cópia, em uma transação |

Uma tabela ou coluna nova entra na cópia sozinha. As cópias antigas passam pelas migrações ao serem abertas. Só não use `BLOB`: a cópia guarda JSON, e um teste acusa.

## Apagar tudo

Em `apagar/`. A tela usa `useApagarTudo()`, de `src/features/banco/PortaDoBanco.tsx`, que chama `pedirApagamento()`, tira todas as telas e abre um diário vazio. Se o app fechar no meio, `abrirBanco()` termina na próxima vez. A ordem e o motivo estão no [ADR 0009](../../docs/adr/0009-apagar-tudo-com-marca.md).

Guardou um dado fora do banco? Confira se o apagar tudo alcança. A pasta do banco e as de arquivos temporários já entram.

## A aparência

Em `aparencia/`. O modo e o movimento escolhidos em Ajustes ficam em um arquivo sem cifra, na pasta do banco, porque valem antes de o diário abrir. As telas usam `useAparencia()`, de `src/features/aparencia/`. Não guarde ali nada do perfil nem do diário.

## Mudar as tabelas

1. Crie `banco/migracoes/NNNN-<o-que-muda>.ts` com o SQL e acrescente no fim da lista em `index.ts`. Não mude uma migração que já saiu em uma versão do app.
2. Se um campo do registro mudar de nome ou de sentido, mude também o JSON em `registro_versao`.
3. Atualize [o diagrama do banco](../../docs/diagrams/database.md). Um teste compara as colunas.
4. Diga na [avaliação de impacto](../../docs/privacidade/avaliacao-de-impacto.md) o que a tabela guarda e até quando, e na [política](../../site/privacidade/index.html) o que a coluna guarda. Um teste acusa a coluna que faltar.

`npm test` leva um diário fictício da versão 1 até a atual e confere se tudo continua lá. O motivo de não haver um ORM está no [ADR 0007](../../docs/adr/0007-migracoes-em-sql.md).
