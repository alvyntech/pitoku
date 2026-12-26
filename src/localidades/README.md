# Localidades

Um arquivo por lugar, com os termos, os anos escolares e o conteúdo da Ajuda: palavras da escola, canais oficiais e fontes. O tipo fica em [`src/domain/localidade.ts`](../domain/localidade.ts). Os textos das telas ficam em [`src/locales/`](../locales/README.md).

A v1 tem só o Brasil. O motivo está no [plano técnico](../../docs/drafts/01-plano-tecnico-v1.md#localidades-na-v1).

## Acrescentar um lugar

1. Confira os termos em mais de uma fonte oficial, como descrito abaixo.
2. Crie o arquivo e acrescente a localidade à lista `LOCALIDADES`, em `index.ts`.
3. Mantenha a quantidade e a ordem dos anos escolares. O perfil guarda a posição, e não o texto.

Os testes conferem os campos vazios, os códigos repetidos, os anos e as fontes.

## Conferir as fontes

Cada palavra e cada canal da Ajuda mostra de onde veio e o dia em que alguém leu a página. O app não atualiza isso sozinho: a data só muda em uma versão nova.

**Quem:** a pessoa que prepara a versão para as lojas. **Quando:** antes de cada envio às lojas e, sem envio, em janeiro e em julho, antes de cada semestre letivo.

1. Abra cada `url` de `fontes` e cada `site` de `canais` no navegador. Um teste automático não basta: alguns sites oficiais barram robôs.
2. Leia os trechos citados. Veja se a norma foi alterada ou revogada e se os telefones continuam iguais.
3. Corrija o texto que mudou. Se não der para confirmar, tire do app.
4. Só então mude `consultadaEm` para o dia da leitura.

Use só páginas oficiais, de preferência o texto da norma já com as alterações. Os textos explicam: não dizem se a escola está certa ou errada, nem o que a família deve fazer ([ADR 0003](../../docs/adr/0003-registrar-sem-interpretar.md)).
