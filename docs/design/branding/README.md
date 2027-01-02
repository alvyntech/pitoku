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
| [ios-escuro.svg](ios-escuro.svg), [ios-tingido.svg](ios-tingido.svg) | Versões do ícone para os modos escuro e tingido do iOS |
| `pitoku-*.png` | Exportações de 16 a 1024 px |

Mudou o símbolo? Rode `npm run icones`. Ele refaz os SVG derivados, os `pitoku-*.png` e as imagens do app em [`assets/marca/`](../../../assets/marca). Não edite os PNG à mão.

### No app

O `app.json` aponta para `assets/marca/`. Depois de mudar uma imagem, gere os projetos nativos de novo.

- **Android:** toda máscara mostra ao menos o círculo central de 66 dp dos 108 dp do ícone. O símbolo cabe nele.
- **iOS escuro:** o fundo é transparente, porque o sistema põe o dele.
- **iOS tingido:** tons de cinza sobre preto. O sistema aplica a cor pela claridade, então as páginas são claras e a capa, apagada.
- **Tela de abertura:** só o símbolo, com 160 dp, sobre o fundo do app em cada modo. O Android 12 recorta essa imagem em um círculo de 192 dp. O fundo precisa ser igual ao de [`background.ts`](../../../src/features/splash/background.ts), senão a tela pisca ao entrar no app.

Os testes em [`marca.test.ts`](../../../tests/brand.test.ts) conferem essas regras e avisam quando um PNG não corresponde ao SVG.

O nome aparece em Montserrat, depois do símbolo, em `--ink`.

## Personagem

O [passarinho roxo](../assets/passarinho-diario.svg) escreve no diário junto com a família. Aparece nas boas-vindas e no topo da tela Hoje. Não comenta, não cobra e não comemora sequência de dias. O app usa a versão em PNG, `assets/marca/passarinho.png`, que o `npm run icones` também refaz.

## Desenhos dos registros

Cada tipo de registro tem um desenho em [`site/desenhos/`](../../../site/desenhos), usado pelo site. O `npm run icones` gera deles os PNG do app, em `assets/registros/`. O nome do tipo aparece sempre junto.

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
| Borda de campo e opção | `#82819d` | `#8988a8` |

As cores do símbolo são `#6C3BFF` (família) e `#00C2D1` (escola). O ciano não serve para texto. A lista completa do app está em [tokens.ts](../../../src/design-system/tokens.ts), e a do protótipo, em [estilo.css](../../prototype/src/estilo.css). A borda de campo é mais escura no app porque a do protótipo não chega ao contraste de 3:1.
