# Dados

O banco cifrado, as migrações e os repositórios. É a única pasta que toca no banco. Pode usar os tipos de `src/domain/` e não importa de `src/features/` nem de `app/`.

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

## Mudar as tabelas

1. Crie `banco/migracoes/NNNN-<o-que-muda>.ts` com o SQL e acrescente no fim da lista em `index.ts`. Não mude uma migração que já saiu em uma versão do app.
2. Se um campo do registro mudar de nome ou de sentido, mude também o JSON em `registro_versao`.
3. Atualize [o diagrama do banco](../../docs/diagrams/database.md). Um teste compara as colunas.

`npm test` leva um diário fictício da versão 1 até a atual e confere se tudo continua lá. O motivo de não haver um ORM está no [ADR 0007](../../docs/adr/0007-migracoes-em-sql.md).
