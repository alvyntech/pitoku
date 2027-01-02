# Dados

O banco cifrado, as migrações, os repositórios, a cópia, o apagar tudo e a aparência escolhida. É a única pasta que toca no banco. Pode usar os tipos de `src/domain/` e não importa de `src/features/` nem de `app/`.

O banco só é aberto por `openDatabase()`, em `database/database.ts`, que confere a cifra e a chave antes e depois aplica as migrações. O que acontece quando algo falta está no [ADR 0005](../../docs/adr/0005-chave-e-backup-do-banco.md).

## Ler e guardar

As telas usam `useRepositorios()`, de `src/features/database/useRepositories.ts`:

```ts
const { entries } = useRepositorios()
await entries.create(profileId, { type: 'full_day', date: '2026-03-02' })
```

- Os dados passam pelas regras de `src/domain/` antes de entrar. O que não pode ser guardado dá `InvalidDataError`, com o nome do campo.
- Toda escrita passa por `inTransaction()`, em `database/connection.ts`. Uma escrita fora dela pode ser desfeita junto com outra.
- O registro que ainda está sendo escrito fica em `drafts`, também no banco cifrado. `entries.create(profileId, data, { fromDraft: true })` guarda e tira o rascunho juntos.
- `entries.edit()` guarda sozinho a versão anterior.
- `entries.remove()` tira o registro e as versões do banco na hora e devolve o que saiu. Para desfazer, passe isso a `entries.restore()`. Não guarde em outro lugar: quem apaga espera que não fique nada.

## A cópia cifrada

Em `backup/`. O formato do arquivo e o motivo de cada escolha estão no [ADR 0008](../../docs/adr/0008-formato-da-copia-cifrada.md).

| Função | O que faz |
|---|---|
| `createBackup()` | Lê o banco inteiro e devolve o arquivo `.pitoku` |
| `openBackup()` | Abre e confere tudo em um banco na memória. Não toca no diário |
| `replaceDiary()` | Troca o diário pelo da cópia, em uma transação |

Uma tabela ou coluna nova entra na cópia sozinha. As cópias antigas passam pelas migrações ao serem abertas. Só não use `BLOB`: a cópia guarda JSON, e um teste acusa.

## Apagar tudo

Em `erase/`. A tela usa `useApagarTudo()`, de `src/features/database/DatabaseGate.tsx`, que chama `requestErase()`, tira todas as telas e abre um diário vazio. Se o app fechar no meio, `openDatabase()` termina na próxima vez. A ordem e o motivo estão no [ADR 0009](../../docs/adr/0009-apagar-tudo-com-marca.md).

Guardou um dado fora do banco? Confira se o apagar tudo alcança. A pasta do banco e as de arquivos temporários já entram.

## A aparência

Em `appearance/`. O modo e o movimento escolhidos em Ajustes ficam em um arquivo sem cifra, na pasta do banco, porque valem antes de o diário abrir. As telas usam `useAparencia()`, de `src/features/appearance/`. Não guarde ali nada do perfil nem do diário.

## Mudar as tabelas

1. Crie `database/migrations/NNNN-<o-que-muda>.ts` com o SQL e acrescente no fim da lista em `index.ts`. Não mude uma migração que já saiu em uma versão do app.
2. Se um campo do registro mudar de nome ou de sentido, mude também o JSON em `entry_version`.
3. Atualize [o diagrama do banco](../../docs/diagrams/database.md). Um teste compara as colunas.
4. Diga na [avaliação de impacto](../../docs/privacidade/avaliacao-de-impacto.md) o que a tabela guarda e até quando, e na [política](../../site/privacidade/index.html) o que a coluna guarda. Um teste acusa a coluna que faltar.

`npm test` leva um diário fictício da versão 1 até a atual e confere se tudo continua lá. O motivo de não haver um ORM está no [ADR 0007](../../docs/adr/0007-migracoes-em-sql.md).
