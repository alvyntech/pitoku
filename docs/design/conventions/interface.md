# Convenções da interface

Regras para quem desenha ou programa as telas. As que têm número vêm do [PRD, seção 6.2](../../prd-pitoku.md#62-design-neuroinclusivo), ou do protótipo.

## Toque, cor e movimento

- Alvo de toque de pelo menos **48 px** (44 pt no iPhone). Em caixas de seleção, a linha inteira é o alvo.
- Contraste WCAG 2.2 AA nos dois temas. O tema segue o sistema por padrão, e a pessoa pode fixar um em Ajustes ([por quê](../../adr/0011-escolha-de-claro-ou-escuro.md)).
- O violeta fica para a ação principal, o que dá para tocar, o que está escolhido e o ícone das linhas. Texto comum não leva violeta.
- O vidro do iOS aparece **só nas barras**: abas, cabeçalho e os botões deles. Cartão, linha, campo e o conteúdo das folhas têm fundo opaco. Com vidro atrás do texto, o contraste mudaria conforme o que passa por baixo. Não use `expo-glass-effect` nem desfoque no conteúdo.
- Cartão e grupo de linhas não têm borda. O fundo os separa da tela.
- Cor nunca é o único sinal: “Aguardando resposta” tem ícone e texto.
- Animação curta, que não segura o avanço. Com movimento reduzido, no sistema ou em Ajustes, nenhuma. Use `useReduceMotion`.
- Sem som.
- Nada de sequência de dias, contagem regressiva, selo ou lembrete ligado por padrão. Passar semanas sem abrir o app é uso normal.

## Letra

- No iPhone, a letra é a do sistema, a San Francisco, com corpo de 17. No Android, é a Inter.
- O nome Pitoku fica em Montserrat nos dois. O PDF da reunião e a prévia dele ficam em Inter nos dois.
- Use as variantes do `AppText`. Os tamanhos do iPhone seguem os [estilos de texto da Apple](https://developer.apple.com/design/human-interface-guidelines/typography).

### Letra grande

- O texto acompanha o tamanho escolhido no sistema, sem limite. Nada de `numberOfLines`, `maxFontSizeMultiplier` ou altura fixa em volta de um texto.
- A exceção é a folha da prévia do resumo, que é o desenho de um A4. Ela sempre oferece **Ampliar a folha** e **Ver o texto completo**, que seguem o tamanho do sistema.
- Texto ao lado de ícone ou botão quebra em várias linhas (`flexShrink: 1`).
- Em uma linha de grupo, o que não cabe ao lado do nome vai para baixo dele.
- Toda tela rola. O aviso com Desfazer fica depois da área que rola, e não por cima do conteúdo. Ele ocupa no máximo um terço da altura e, se não couber, rola por dentro.
- O título do cabeçalho é a outra exceção. Quem o desenha é o sistema, em uma linha só. Antes do iOS 26, ele também não cresce com a letra do aparelho. Use um nome curto, e não ponha só ali nada que a pessoa precise ler inteiro: o tipo de um registro, por exemplo, fica no conteúdo.
- Os nomes das abas também são desenhados pelo sistema. No iPhone, eles não crescem com a letra do aparelho.

Os [componentes](../../../src/design-system/README.md) já seguem estas regras.

## Leitor de tela

- Todo controle tem papel e um nome que não se repete na tela, a não ser que leve ao mesmo lugar. Se o texto se repete, como em **Editar**, diga de quê: “Editar: Participar em grupo”.
- O nome basta sozinho. A dica só acrescenta, porque dá para desligá-la no aparelho.
- No iPhone, não use os papéis `radio` e `checkbox` nem o estado `busy`: o React Native os diz em inglês. `OptionList` e `Button` já cuidam disso.
- No Android, um campo recebe o nome do texto acima dele, e não de um `accessibilityLabel`, que pode ser lido no lugar do que a pessoa escreveu. `TextField` já cuida disso.
- O que surge ou muda sem a pessoa ir até lá é anunciado nos dois sistemas.
- O gesto de voltar do VoiceOver fecha folhas e telas. A view que recebe `onAccessibilityEscape` precisa existir no iPhone: sem cor de fundo ou `accessibilityViewIsModal`, use `collapsable={false}`. Falta conferir o gesto em aparelho.

O [roteiro para conferir em aparelho](leitor-de-tela.md) tem os percursos e o que ainda é dúvida.

## Navegar

- O cabeçalho é o do sistema. No iPhone, o título é grande e encolhe ao rolar. No Android, ele é sempre o pequeno. Antes do iOS 26 não há vidro: o cabeçalho tem a cor de fundo da tela, para o texto não passar por trás do título.
- No alto das quatro abas, à direita, ficam sempre **Ajustes** e **Registrar**, nesta ordem. Registrar fica na ponta, em destaque. A ação que só uma tela tem vem antes: **Filtrar** no Diário e **Compartilhar** na Reunião.
- Botão do cabeçalho só tem ícone, então precisa de um nome para o leitor de tela. Se algo está ligado, o nome diz: “Filtrar registros, filtro ligado”.
- A Ajuda fica em Ajustes, e o Plano tem um atalho para ela.
- Para voltar, use o botão e o gesto do sistema. Só um formulário tem **Fechar**.
- Ajustes e Ajuda abrem dentro da aba, com a barra à vista. O que tem texto a guardar abre por cima das abas.
- A barra de baixo é a do sistema e só leva de uma aba a outra: **Hoje**, **Diário**, **Plano** e **Reunião**. Nenhuma ação entra nela.
- Use um nome de uma palavra só na barra. O título da tela pode ser mais longo, como “Plano escolar”.
- No iPhone, não dê cor de fundo à barra: ela esconderia o vidro. Só a cor da aba atual é nossa. No Android, as cores vêm dos tokens. Sem elas, viriam do papel de parede.
- Cada aba tem dois ícones: um SF Symbol no iPhone e um Material Symbol no Android. Na aba atual, o do iPhone fica preenchido, para a cor não ser o único sinal. O alvo de Plano não tem essa versão e dá lugar a um círculo cheio. O Android põe um fundo atrás do ícone da aba atual.
- O sistema diz ao leitor de tela o nome, a posição e qual aba está aberta. Não escreva um nome só para ele.
- Tocar na aba aberta volta à primeira tela dela e, depois, ao topo. No Android, Voltar leva a Hoje antes de sair do app.
- No iPhone, o conteúdo passa por baixo da barra, e o sistema deixa espaço no fim da área que rola. O que fica depois dela, como o aviso com Desfazer, precisa parar antes da barra. `Screen` já cuida disso.
- Voltar com texto ou outro campo preenchido e não guardado pergunta antes: **Continuar escrevendo** ou **Sair sem guardar**. Sem nada preenchido, não pergunta.

## Registrar

- O registro mais rápido leva um toque: **Dia completo** é guardado na hora, com **Desfazer**. O mesmo dia não é guardado duas vezes.
- Só a data é obrigatória. Uma frase já basta.
- Todo campo que pede quem participou oferece papéis. Junto ao texto livre fica o lembrete: “Use funções, como ‘direção’ ou ‘colega A’. Evite nomes de outras crianças.”
- Uma escolha que não é obrigatória pode voltar a “Não informado”.
- Se o app fechar no meio de um registro novo, o que foi escrito volta na próxima vez, com um aviso e a opção **Começar outro**.
- Depois de guardar, Hoje confirma e oferece **Desfazer**. Desfeito, oferece **Trazer de volta**: nenhum toque só perde o que a pessoa escreveu.
- Editar mantém a versão anterior, com data e hora.
- Apagar um registro oferece **Desfazer**, sem relógio: vale até sair da tela ou fechar o aviso. Apagar tudo pede duas confirmações.

## Preparar a reunião

- Nada sai do aparelho antes de a família ver a folha que a escola vai receber.
- Mudar ou esconder um item vale só para o resumo. A tela diz que o diário continua como está.
- Antes de compartilhar, diga que o PDF não tem senha e peça para reler o texto. Isso vale também para o botão do alto da tela.
- Quando algo fica fora da folha, diga quantos itens e mostre como ver todos.

## Tom

Escreva para alguém cansado, que está com o celular numa mão só. Frases curtas, em português do Brasil, sem jargão.

| Em vez de | Escreva |
|---|---|
| Ocorrência | Incidente ou registro |
| Meta irregular | Meta em aberto |
| A escola não respondeu | Aguardando resposta |
| Você não registra há 5 dias | Nada. Não cobre |
| Descumprimento | O fato, com data |

- Descreva o que aconteceu, sem concluir de quem é a culpa.
- “Algo que funcionou” vem primeiro onde houver ordem a escolher.
- Não prometa resultado e não use diagnóstico, “tratamento” ou “terapia”.
- Os textos passam por revisão de adultos autistas e com TDAH antes da publicação.
