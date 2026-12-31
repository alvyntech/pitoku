# Drafts

The idea behind the project: architecture, design and decisions that are planned but may still change. Use these documents to understand the intent, not as a description of what is already built.

## Documents

Number the files in reading order (`01-architecture.md`, `02-features.md`) and list them here:

| Document | Read it to learn about |
|---|---|
| [01-plano-tecnico-v1.md](01-plano-tecnico-v1.md) | A stack da v1, o que os testes cobrem e o que ainda está em aberto |
| [02-caminho-ate-o-beta.md](02-caminho-ate-o-beta.md) | O passo a passo do que não é código: nome, contas, revisões e beta fechado |
| [03-entrevistas.md](03-entrevistas.md) | Como conversar com famílias e professores antes do beta |
| [04-termo-das-entrevistas.md](04-termo-das-entrevistas.md) | O modelo de termo dessas conversas, à espera do jurídico |
| [05-fichas-das-lojas.md](05-fichas-das-lojas.md) | Os textos e as respostas para a App Store e o Google Play |

O arquivo [materiais/diario-ficticio.pitoku](materiais/diario-ficticio.pitoku) é uma cópia com 1.000 registros inventados, para testar o app. A senha é `diario ficticio`.

## Status labels

Mark each item with one of these labels:

| Label | Meaning | What you can do |
|---|---|---|
| **Decided** | Confirmed choice | Build on it |
| **Proposed** | Suggested, not confirmed | Confirm it before you build on it |
| **Open** | Needs a decision or a test | Don't assume an answer |

## Keeping drafts useful

- Give every new item a status label.
- Use the terms from the [glossary](../GLOSSARY.md).
- Edit the existing document when an idea changes, instead of adding a second version.
- When a decision meets the [ADR criteria](../adr/README.md), record it there and link to it from the draft.
- When a feature is built, update or remove its draft so the two don't disagree.
