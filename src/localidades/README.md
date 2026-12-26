# Localidades

Um arquivo por lugar, com os termos, os anos escolares, as siglas e as fontes. O tipo fica em [`src/domain/localidade.ts`](../domain/localidade.ts). Os textos das telas ficam em [`src/locales/`](../locales/README.md).

A v1 tem só o Brasil. O motivo está no [plano técnico](../../docs/drafts/01-plano-tecnico-v1.md#localidades-na-v1).

## Acrescentar um lugar

1. Confira os termos em mais de uma fonte oficial e anote cada uma em `fontes`, com a data.
2. Crie o arquivo e acrescente a localidade à lista `LOCALIDADES`, em `index.ts`.
3. Mantenha a quantidade e a ordem dos anos escolares. O perfil guarda a posição, e não o texto.

Os testes conferem os campos vazios, os códigos repetidos, os anos e as fontes.
