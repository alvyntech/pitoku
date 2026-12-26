# Marca do Pitoku

O nome é **Pitoku**, escolhido em dezembro de 2026. Antes dele, o protótipo usava o nome de trabalho “Pauta”. A disponibilidade nas lojas e no INPI ainda precisa ser confirmada antes do primeiro envio.

## Símbolo

O livro aberto representa a conversa entre família e escola: uma página para cada lado, com o recorte circular da Alvyn Tech no encontro das duas. Funciona sem o nome e sem a sigla de nenhum país.

| Arquivo | Uso |
|---|---|
| [simbolo.svg](simbolo.svg) | Símbolo transparente, ao lado do nome. É a fonte dos outros |
| [icone.svg](icone.svg) | Ícone quadrado do app |
| [mini.svg](mini.svg) | 32 px ou menos, sem os detalhes da capa |
| [android-foreground.svg](android-foreground.svg), [android-mono.svg](android-mono.svg) | Camadas do ícone adaptativo |
| `pitoku-*.png` | Exportações de 16 a 1024 px |

Mudou o símbolo? Rode `node docs/design/branding/exportar-icones.mjs`, que precisa do `rsvg-convert`. Não edite os PNG à mão.

O nome aparece em Montserrat, depois do símbolo, em `--ink`.

## Personagem

O [passarinho roxo](../assets/passarinho-diario.svg) escreve no diário junto com a família. Aparece nas boas-vindas e no topo da tela Hoje. Não comenta, não cobra e não comemora sequência de dias.

## Cores

| Papel | Claro | Escuro |
|---|---|---|
| Fundo | `#f7f8fc` | `#131321` |
| Cartão | `#ffffff` | `#1e1e31` |
| Texto | `#201c3e` | `#f4f3ff` |
| Texto secundário | `#676782` | `#b5b4cf` |
| Ação principal | `#6237e9` | `#6237e9` |
| Destaque em texto | `#5c32da` | `#bfabff` |
| Positivo | `#067258` sobre `#e0f7ef` | `#80ead2` sobre `#153c36` |
| Em aberto, aguardando | `#9c4b0c` sobre `#fff2dc` | `#ffc484` sobre `#422e22` |
| Apagar | `#bb3342` | `#ff94a2` |

As cores do símbolo são `#6C3BFF` (família) e `#00C2D1` (escola). O ciano não serve para texto. A lista completa está em [estilo.css](../../prototype/src/estilo.css).
