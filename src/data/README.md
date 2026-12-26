# Dados

O banco cifrado, as migrações e os repositórios. É a única pasta que toca no banco. Pode usar os tipos de `src/domain/` e não importa de `src/features/` nem de `app/`.

O banco só é aberto por `abrirBanco()`, em `banco/banco.ts`, que confere a cifra e a chave antes. As telas recebem o banco aberto com `useBanco()`, de `src/features/banco/PortaDoBanco.tsx`. O que acontece quando algo falta está no [ADR 0005](../../docs/adr/0005-chave-e-backup-do-banco.md).
