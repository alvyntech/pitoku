# Plano técnico da v1

Como pretendemos construir a [fase 1 do PRD](../prd-pitoku.md#5-requisitos-funcionais-por-fase). Parte do plano do Diário do IEP, de 13/12/2026, ajustado para começar pelo Brasil. Por enquanto existem o projeto Expo, as boas-vindas, a tela Hoje com o Dia completo, os formulários dos seis tipos de registro, o Diário com filtros, o detalhe de cada registro com editar, histórico e apagar, as metas e os apoios do plano, a revisão semanal dos apoios, a aba Reunião com a prévia do resumo, o PDF e o texto para copiar, a Ajuda com as palavras da escola e os canais oficiais, a base de textos e localidades, os componentes visuais, o banco com as regras e os repositórios, a cópia cifrada, o apagar tudo, os Ajustes e a tela Sobre. As etapas estão nas issues do repositório.

## O que a v1 entrega

RF-01 a RF-09: um perfil, plano, registros, revisão semanal, linha do tempo, resumo em PDF, cópia cifrada, apagar tudo e ajuda. Tudo gratuito, sem compra no app, porque o PRD deixa no plano pago só recursos da fase 2.

## Stack

| Camada | Escolha | Status |
|---|---|---|
| App | Expo SDK 58, React Native e TypeScript ([ADR 0004](../adr/0004-expo-sdk-58.md)) | **Decided** |
| Banco | `expo-sqlite` com SQLCipher ([ADR 0002](../adr/0002-banco-cifrado-com-sqlcipher.md)) | **Decided** |
| Chave do banco | `expo-secure-store` ([ADR 0005](../adr/0005-chave-e-backup-do-banco.md)) | **Decided** |
| Migrações e consultas | SQL direto sobre o `expo-sqlite`, sem ORM ([ADR 0007](../adr/0007-migracoes-em-sql.md)) | **Decided** |
| Cópia cifrada | scrypt e AES-256-GCM, pelo `react-native-quick-crypto`, em um [formato versionado](../adr/0008-formato-da-copia-cifrada.md). `expo-file-system` escolhe e salva o arquivo, e `expo-sharing` compartilha | **Decided** |
| Interface | [Componentes próprios](../../src/design-system/README.md) com `StyleSheet` e os tokens do Pitoku ([ADR 0006](../adr/0006-estilos-sem-biblioteca.md)) | **Decided** |
| Navegação | Expo Router, com as [abas do sistema](../../src/features/navigation/TabsLayout.tsx), de `expo-router/native-tabs`: vidro no iOS 26 e Material no Android. O nome das abas não cresce com a letra no iPhone. Aceitamos isso em troca da posição lida pelo leitor de tela e do retorno ao topo. O `expo-symbols` traz os ícones do Android | **Decided** |
| Escolher data | Calendário do sistema, com `@react-native-community/datetimepicker`: diálogo no Android, folha no iPhone. Já vem com o tamanho de letra, o idioma e o leitor de tela do aparelho | **Decided** |
| PDF | HTML em `expo-print` (`printToFileAsync`) e `expo-sharing` | **Decided** |
| Textos | [Arquivos por idioma](../../src/locales/README.md), separados dos [pacotes de localidade](../../src/regions/README.md), em TypeScript e sem biblioteca | **Decided** |
| Testes | Vitest nas regras, sem simulador. `test-renderer` onde o comportamento depende do React. `yoga-layout`, o motor de layout do React Native, onde algo precisa caber na tela | **Decided** |
| Verificação | GitHub Actions em cada pull request e na `main`: tipos, lint, formatação, testes e bundle, sem publicar. Está escrita, mas [ainda não rodou](#em-aberto) | **Decided** |
| Builds | EAS, com numeração remota | **Decided** |

## Estrutura

A mesma do Tralalá: `app/` com telas finas, `src/domain/` com regras puras, `src/data/` com banco e repositórios, `src/features/` por funcionalidade. O `domain/` não importa React, Expo nem o banco, e o lint barra. Veja [as partes do aplicativo](../diagrams/application.md) e [o banco](../diagrams/database.md).

## Localidades na v1

A v1 traz só o Brasil. O PRD pede cinco localidades, mas os termos de Ontário, Colúmbia Britânica, Saskatchewan e Québec foram conferidos em uma fonte por lugar, e um termo errado confundiria a família na conversa com a escola. **Decided**

- Os quatro pacotes não estão no código nem aparecem na escolha. O texto deles está só no protótipo.
- Cada um entra depois como um arquivo em `src/regions/`, quando os termos forem revisados. As telas não mudam.
- Os textos recebem os termos por parâmetro. Trocar a localidade refaz todos de uma vez, sem reiniciar. Isso está pronto e testado, mas nenhuma tela oferece a troca: a escolha em Ajustes [fica para a segunda localidade](#em-aberto).
- A Ajuda vem inteira no app. Cada texto mostra a fonte e a data, e [quem prepara a versão confere tudo](../../src/regions/README.md#conferir-as-fontes) antes de cada envio às lojas, em janeiro e em julho.
- O perfil guarda o código da localidade e a posição do ano escolar, e não o nome. Assim a troca muda o que aparece, e não os registros.

## Boas-vindas

Uma tela só, em vez das três do protótipo, para chegar ao primeiro registro em menos de um minuto. **Decided**

- Pede o apelido e o ano escolar. O plano não é pedido: a tela avisa que ele pode ficar para depois.
- A localidade é a do Brasil, a única da v1, e não é perguntada.
- **Já tenho uma cópia** traz o diário de outro aparelho, sem criar um antes.
- Sem perfil, nenhuma outra tela abre. Depois de criar o diário, o app segue para Hoje, a tela inicial.

## Hoje

Segue a variante A do protótipo, com os seis tipos à vista. **Decided**

- **Dia completo** é guardado no toque, com Desfazer. Depois de desfazer, **Trazer de volta** devolve o registro igual, até fechar o aviso, guardar outro registro ou sair da tela. Um dia que já está como completo não é guardado de novo: a tela avisa.
- Os outros cinco tipos abrem `/new-entry` com `type` e `date` no endereço.
- A data vai só até hoje. Quando o dia vira, mesmo com a tela aberta, a data passa para a nova.
- “Aguardando resposta” lista todas as conversas pendentes, sem contar há quantos dias. “Últimos registros” mostra três.
- O passarinho aparece menor que no protótipo, ao lado da pergunta. Assim o texto não fica sobre o desenho e sobra altura para os botões.

### Os seis tipos em 390 × 844

O teste de [`TodayScreen`](../../src/features/today/TodayScreen.test.tsx) monta a tela no espaço que a barra de abas deixa e calcula o layout com o Yoga. O cabeçalho e a barra são do sistema, e o teste usa alturas estimadas. O cabeçalho tem 106 no iPhone, com o título grande, e 56 no Android. A barra tem 49 e 80, mais a margem de baixo. A letra é maior no iPhone, então cada sistema tem a sua conta. O iPhone tem margens de 47 em cima e 34 embaixo. O Android, com três botões, tem 24 e 48. O apelido é o mais longo que o campo aceita.

| Trecho | Vai até, no iPhone | Vai até, no Android |
|---|---|---|
| Margem do sistema e cabeçalho com o título | 153 | 80 |
| Data e pergunta com o desenho | 333 | 261 |
| Primeira linha de botões | 441 | 367 |
| Segunda linha de botões | 541 | 464 |
| Fim da área que rola, com o aviso de Desfazer | 677 | 628 |
| Começo da barra de abas | 761 | 716 |

Com a data de hoje, os seis tipos cabem nos dois, com ou sem o aviso, e também em um iPhone com 59 em cima. Com outra data, a tela ganha “Voltar para hoje”, e os botões descem, mas continuam cabendo:

- **No Android**, vão até 528, e a área que rola, com o aviso, vai até 604.
- **No iPhone**, com uma data do mesmo ano, vão até 605, e a área que rola, até 651.
- **No iPhone, com uma data de outro ano**, a data ocupa duas linhas, e os botões vão até 627, ou 639 com 59 em cima. A área que rola vai até 651. A semana no alto de Hoje ([#87](https://github.com/alvyntech/pitoku/issues/87)) vai trocar essa parte da tela, e a conta será refeita.

A conta do iPhone usa as larguras da Inter, porque a San Francisco não pode ficar no repositório. Falta conferir em aparelho. Com letra grande, os botões passam para duas colunas ou uma, e a tela rola.

## Novo registro

Um formulário só, em `/new-entry`, que mostra os campos de `FIELDS_BY_TYPE`. **Decided**

- São três passos: **Registrar**, o tipo e **Guardar no diário**. De Hoje são dois, porque o botão já é o tipo. O que se escreve no meio é opcional.
- Quem participou, o meio e o apoio são listas que abrem em uma folha e podem voltar a “Não informado”. O apoio só aparece se houver algum no plano.
- **Trocar o tipo** mantém o que foi escrito. Vão para o diário só os campos do tipo final.
- Em Registrar, **Dia completo** também abre o formulário, com data e observação. A regra de não repetir o dia é a mesma de Hoje.
- As horas aceitam “1,5” ou “1.5”, de 0 a 24. O app não tira horas, papéis nem resposta do texto livre ([ADR 0003](../adr/0003-registrar-sem-interpretar.md)).
- Depois de guardar, volta para Hoje, que confirma e oferece **Desfazer**. Um toque errado ali não perde o texto: **Trazer de volta** vale até fechar o aviso, guardar outro registro ou sair da tela. O que saiu fica só na memória.

### Rascunho

O sistema pode fechar o app sem avisar, como em uma ligação longa. Por isso o rascunho vai para o banco a cada mudança, e não só ao sair. **Decided**

- Fica na tabela `draft` do banco cifrado, um por perfil. É tão sensível quanto um registro, então não pode ir para um arquivo ou uma preferência sem cifra. Como está no banco, a cópia cifrada também o leva.
- Ao abrir um novo registro, o rascunho aparece como estava, mesmo que a pessoa toque em outro tipo, e um aviso explica. **Começar outro** pergunta antes de descartar.
- Se não der para ler o rascunho, a tela avisa e oferece **Tentar de novo**, sem abrir o formulário. Um formulário vazio gravaria por cima do que já existe.
- Os campos que o tipo atual não mostra também ficam no rascunho. Se só restarem eles, a tela fecha sem perguntar, e o rascunho é apagado.
- Guardar tira o rascunho na mesma transação que cria o registro. Nunca ficam os dois.
- **Sair sem guardar** apaga o rascunho: a pessoa já escolheu perder o texto.
- Só o tipo e a data não formam um rascunho.

## Diário

A linha do tempo do RF-06, do mais recente ao mais antigo, com um título por dia. **Decided**

- São dois filtros: **Aguardando resposta** e um tipo por vez. Eles valem juntos, e **Limpar filtros** tira os dois com um toque. A busca por texto do protótipo ficou fora, porque o PRD não a pede.
- Só conversas aguardam resposta. Se os dois filtros não combinam, a lista vazia explica isso.
- A tela lê todos os registros que passam pelos filtros, e uma `SectionList` monta só os que estão perto da tela. O título do dia não fica preso no topo, porque com letra grande cobriria os registros.
- Tocar em um registro, aqui ou em Hoje, abre `/entry/[id]`, com tudo o que foi informado.
- **Marcar como respondida** fica no detalhe. O dia já vem como hoje e pode ser outro, desde o dia da conversa. A conversa sai das pendências, continua no diário e a tela oferece **Desfazer**.
- Marcar e desfazer são edições: cada uma guarda a versão anterior.

### Editar

Abre em `/entry/[id]/edit`, com o formulário do novo registro já preenchido. **Decided**

- Dá para mudar tudo, também o tipo e a data. Em uma conversa, a resposta pode ser “Não informado”, “Aguardando resposta” ou “Respondida”, com o dia.
- Se a data da conversa passar do dia da resposta, a tela avisa e não guarda. O app não corrige uma das duas sozinho.
- Mudar para **Dia completo** segue a regra de não repetir o dia.
- Guardar sem mudar nada não cria versão.
- Ao trocar o tipo, os campos que o novo não tem saem do registro e continuam na versão anterior.
- A edição não vira rascunho. Se o app fechar no meio, o registro continua como estava, e a mudança se perde. O rascunho é um só, e é do registro novo, que ainda não existe em nenhum outro lugar.
- **Ver as versões anteriores** fica no detalhe, recolhido. Cada versão aparece inteira, com o dia e a hora até quando valeu. O app não marca o que mudou nem deixa voltar a uma versão com um toque: a família edita de novo.

### Apagar

Fica no detalhe do registro. Um toque apaga, sem pergunta, porque dá para desfazer. **Decided**

- O registro e as versões saem do banco na hora, na mesma transação. Nada fica marcado como apagado, então a cópia cifrada também não leva o que a família já tirou.
- O que saiu fica só na memória da tela. **Desfazer** devolve tudo com os mesmos ids, datas e versões.
- O prazo não tem relógio, para não apressar ninguém. Ele termina quando a pessoa sai da tela ou fecha o aviso, e a tela diz isso.
- Se o app fechar durante o prazo, o registro continua apagado. A outra saída, trazê-lo de volta na próxima abertura, pediria guardar no banco o que a família mandou apagar.
- O SQLCipher liga o `secure_delete` do SQLite em todo banco cifrado: o espaço de uma linha apagada é coberto com zeros. Os testes ligam a mesma opção e procuram o texto no arquivo.

## Metas

Ficam na aba Plano, que é montada por seções: metas e apoios. **Decided**

- O formulário abre em uma folha sobre a aba, sem rota própria. Só a frase da meta é obrigatória.
- As duas ou três metas do PRD são uma sugestão escrita na tela. A quarta entra sem aviso, e o texto não tem limite de letras, porque a família copia o que a escola escreveu.
- A pergunta aparece no cartão da meta em aberto. É calculada na hora e não fica no banco, então preencher o critério ou arquivar já a retira. O resumo da reunião deve usar a mesma regra, `goalQuestion`.
- Arquivar oferece **Desfazer**. As arquivadas continuam na aba, recolhidas, e podem voltar ao plano. Não há como apagar uma meta sozinha.

## Apoios

Dividem a aba com as metas e usam a mesma seção e a mesma folha, com os textos deles. **Decided**

- Só a frase é obrigatória. A seção explica o que é um apoio com a sigla do plano na localidade.
- A folha de criar oferece quatro exemplos. Tocar em um só preenche o campo. Eles somem quando a pessoa escreve a própria frase, e os que já estão no plano não voltam a aparecer.
- Um apoio arquivado sai das semanas sem resposta e continua nas que a família já respondeu. A revisão semanal usa esta regra, `supportsToReview`.

## Revisão semanal

Abre em `/weekly-review`, por um cartão na aba Plano que aparece quando há algum apoio. **Decided**

- A semana vai de segunda a domingo, no calendário do aparelho, e é guardada pela segunda-feira. Se ela vira com a tela aberta, a tela passa para a nova. Quem está vendo uma semana antiga continua nela.
- Cada resposta é guardada no toque. Outro toque troca, e **Tirar resposta** deixa o apoio como estava. A resposta de um apoio arquivado pode ser trocada, mas não tirada: sem ela, o apoio sairia da semana.
- Dá para voltar a qualquer semana, e nunca passar da atual. Não há prazo para responder.
- “Semanas anteriores” vai da semana passada até a primeira com resposta, oito por vez, com a palavra marcada em cada apoio. Um apoio sem resposta não aparece ali, porque pode ter sido criado depois daquela semana. Ao abrir a semana, dá para responder a todos os apoios ativos. Uma semana inteira sem resposta aparece só como “Não respondida”. Antes da primeira resposta, a lista não aparece.
- O protótipo mostra “1 de 3 apoios revisados”, uma porcentagem e uma barra. Elas ficaram fora: parecem nota, e o [ADR 0003](../adr/0003-registrar-sem-interpretar.md) não permite.
- O app não lembra de responder. O cartão do plano também não diz que falta.

## Resumo da reunião

As regras são funções puras em `src/domain/`. A tela e o PDF só mostram o resultado. **Decided**

| Função | O que devolve | Quem usa |
|---|---|---|
| `buildSummary` | O resumo inteiro do período, em seções e itens com id | A tela, que pode esconder ou mudar um item sem tocar no diário |
| `adjustSummary` | O resumo com o que a família mudou ou escondeu, sem mudar o original | A tela, antes de `paginateSummary` e `summaryText` |
| `paginateSummary` | As linhas prontas de uma folha A4 e quantos itens ficaram fora | A prévia e o PDF, com as medidas de `PAGE` |
| `summaryText` | O texto completo, com todos os itens | A tela, em **Ver o texto completo**, e o **Copiar o texto** |

- As seções vêm sempre nesta ordem: O que funcionou, Dias na escola, Incidentes, Conversas, Apoios e Metas e perguntas. Só a primeira não pode ser desligada. Uma seção vazia continua na página e diz que não há registros.
- O período filtra os registros e as semanas que tocam nele. As metas são as ativas de hoje, com as em aberto primeiro e a pergunta de `goalQuestion`.
- Dias na escola conta os dias registrados e as horas informadas, sem comparar. Um tipo sem registro não aparece como zero, porque pode só não ter sido anotado. A lista traz os dias encurtados, os pedidos para ficar em casa e os dias completos em que a família escreveu algo.
- As conversas começam pelas que aguardam resposta. Os apoios dizem em quantas semanas cada resposta foi marcada, sem porcentagem.

### Quando não cabe em uma página

1. Se tudo couber, a página traz tudo, sem cortar nenhum texto.
2. Se não, cada texto começa com até três linhas, e o que for cortado termina em reticências. A pergunta da meta nunca é cortada.
3. Entram primeiro um exemplo do que funcionou, a contagem dos dias e todas as metas em aberto. Depois, um item de cada seção por vez, do mais recente ao mais antigo, até encher.
4. Se as metas em aberto não couberem, os textos caem para duas linhas e depois para uma. Só então alguma fica fora.
5. As linhas que sobrarem voltam para os textos cortados, uma por vez para cada um.
6. Cada seção diz quantos itens faltam, e o rodapé soma os que ficaram fora e os que aparecem só em parte.

O app não mede a letra na tela. A largura de cada letra é um teto, conferido nos testes com a fonte Inter. Por isso o mesmo resumo dá a mesma página em qualquer aparelho. A prévia e o PDF usam a Inter e não quebram as linhas de novo. Emoji e outros alfabetos têm só uma folga estimada.

### A tela

Fica na aba Reunião, com as escolhas, a prévia e os itens, nesta ordem. **Decided**

- O período pode ser as últimas 4 semanas, que é o padrão, as últimas 12 semanas, este ano desde janeiro ou datas próprias. Os prontos acabam hoje, com o dia de hoje, e as datas próprias não passam dele. As datas próprias começam pelo período que estava à vista.
- A tela lê o diário inteiro ao abrir e ao voltar para ela. Trocar o período ou as seções só refaz a conta, e por isso a prévia muda na hora. Se a leitura falhar, não aparece folha nenhuma: uma prévia velha poderia levar algo que a família já corrigiu.
- A prévia desenha as linhas de `paginateSummary`, em preto sobre branco nos dois modos. A folha inteira cabe na largura da tela. **Ampliar a folha** deixa a letra do tamanho da do app, e **Ver o texto completo** mostra tudo sem cortes.
- O aviso de quantos itens ficaram fora aparece antes da folha e também dentro dela. Na lista, cada item que não entrou tem uma etiqueta.
- Editar ou esconder um item vale só para o resumo, e nada disso é escrito no banco. Os ajustes ficam na memória e somem quando o app fecha. A tela avisa.
- Um ajuste continua quando o item sai do período ou da seção e depois volta.
- Se os fatos de um item mudarem depois da edição, como a contagem de dias em outro período, ele volta ao texto original, e a tela pede para conferir. A forma de mostrar a data não conta como mudança. A contagem dos dias e as respostas de um apoio são totais do período: trocar as datas já pede para conferir, mesmo que o número seja igual, porque a família pode ter citado o período no texto. A virada do dia também muda as datas de um período pronto.
- Uma seção com todos os itens escondidos sai da folha, porque dizer que não há registros seria falso. “O que funcionou” continua e diz que nenhum exemplo foi incluído.
- A pergunta de uma meta em aberto não pode ser editada. Dá para esconder a meta inteira.

### O PDF e o texto

**Compartilhar em PDF** fica logo abaixo da prévia, e **Copiar o texto**, dentro do texto completo. **Decided**

- `pageHtml` recebe a mesma página que a prévia desenha, já com as edições e sem os itens escondidos. O teste compara as linhas das duas.
- A folha é um SVG que ocupa a largura do papel, dentro do HTML. Cada linha tem o lugar marcado, e por isso nenhuma quebra de novo. Também não importa quantos pontos cada sistema põe em uma página.
- O desenho acaba 10 pontos antes do fim do papel, dentro da margem branca. É a folga para um arredondamento não criar uma segunda página.
- Todo texto é escapado. A página não tem script nem endereço, e a política de segurança dela barra os dois. A Inter vai junto, em `pdfGlyphs.json`: `npm run pdf-glyphs` separa as letras latinas nos dois pesos usados. Um emoji ou outro alfabeto sai com uma fonte do aparelho.
- O texto e o traço são em preto puro, porque o cinza sai pontilhado em uma impressora sem cor.
- O `textZoom` fica em 100. Sem ele, o Android aumentaria a letra do papel junto com a do aparelho.
- O arquivo se chama `resumo-da-reuniao-AAAA-MM-DD.pdf`, sem o apelido.
- No iPhone, o PDF sai da pasta temporária quando a folha de compartilhamento fecha. No Android, um minuto depois de a pessoa voltar ao app: o sistema não diz se ela desistiu, e o outro app ainda pode estar lendo. Se algo falhar, sai na hora. O app também limpa a pasta antes de cada PDF e sempre que abre.
- O texto copiado não aparece no aviso do Android nem vai para os outros aparelhos da Apple. O app não limpa a área de transferência depois.
- No computador, o Chromium imprimiu a folha em uma página A4, também com 387 registros. **Falta ver em um iPhone e em um Android**, que usam outros motores, e no papel.

## Ajustes

Reúne o perfil, a aparência, a cópia e o apagar tudo em uma tela só. Toda mudança vale na hora. **Decided**

- O modo é **Como no aparelho**, **Sempre claro** ou **Sempre escuro**. O fixado passa pelo `Appearance` do React Native, e por isso alcança também o calendário, as perguntas do sistema e, no iPhone, o teclado. A tela de abertura aparece antes de o app ler a escolha e segue sempre o aparelho.
- O movimento é **Como no aparelho** ou **Reduzido**. Não há opção de animar quando o aparelho pede para não animar.
- Reduzido tira a animação entre telas e a das folhas. O calendário e as perguntas do sistema seguem só o aparelho, e o teclado também: a folha sobe junto com ele.
- O tamanho da letra só vem do aparelho. Um segundo ajuste no app somaria com o do sistema.
- A aparência fica em `pitoku.appearance.json`, na pasta do banco e fora dele, com o modo e o movimento e nada mais. O app precisa dela antes de abrir o diário. Nessa pasta, o apagar tudo a alcança ([ADR 0009](../adr/0009-apagar-tudo-com-marca.md)) e o backup do sistema não a leva. A cópia cifrada também não: a escolha é de quem usa o aparelho, e não do diário.
- Se não der para guardar a escolha, ela vale até o app fechar, e a tela avisa.
- O apelido muda em uma folha, com botão de guardar. O ano escolar é guardado no toque.
- A localidade aparece sem botão, porque a v1 só tem o Brasil. A escolha entra junto com a segunda localidade.
- O app não toca som e não envia notificações, então não há o que ligar. O `app.json` barra a permissão de notificação no Android, mesmo se uma biblioteca pedir.

## Apagar tudo

Sai de Ajustes e abre uma tela própria. A ordem de apagar está no [ADR 0009](../adr/0009-apagar-tudo-com-marca.md). **Decided**

- São dois passos depois de Ajustes: o botão da tela e a pergunta do sistema. O toque em Ajustes só abre a tela.
- A tela diz o que sai e o que fica, e oferece **Guardar uma cópia** antes. A cópia é um convite, e não uma condição.
- No fim, o app volta às boas-vindas e avisa que tudo foi apagado. Se o diário novo não abrir, a tela de falha também diz que o apagamento terminou.

### O diário que não abre

Com o diário fechado não há Ajustes. Por isso a tela que explica a falha oferece **Trazer uma cópia** e **Começar de novo** quando a chave sumiu ou o arquivo está danificado ou sem cifra. As regras estão no [ADR 0005](../adr/0005-chave-e-backup-do-banco.md). **Decided**

- **Tentar de novo** continua sendo o botão principal. As duas saídas vêm depois, com a explicação do que se perde.
- São duas confirmações, como em Apagar tudo. Antes de apagar, o app tenta abrir mais uma vez. Se conseguir, mostra o diário e avisa que nada foi apagado.
- As duas saídas também levam a aparência escolhida, porque usam a mesma rotina de Apagar tudo.
- Falta ver em aparelho: a pergunta do sistema por cima da folha, no iPhone, onde fica o foco do leitor de tela depois que ela some, e a escolha do arquivo a partir dessa tela, nos dois sistemas.

## Sobre o Pitoku

Sai de Ajustes. Conta onde os dados ficam, o que acontece ao apagar o app e o que ele não faz. **Decided**

- Essa explicação cabe em uma tela de 390 × 844, pela conta do Yoga. A política, o contato, a versão e as licenças vêm depois, com rolagem.
- Tudo vem no app. Só a política e o e-mail saem dele, com um toque. O e-mail abre sem versão, aparelho nem nada do diário preenchido.
- A versão é a do `app.json`, lida com `expo-constants`. O `expo prebuild` põe a mesma no projeto nativo, e é essa que a loja mostra. O número do build, que fica no EAS, não aparece.
- As licenças são geradas por [`licenses.mjs`](../../scripts/licenses.mjs), e não escritas à mão. Ele junta o que o Metro põe no bundle, o que o Expo liga ao código nativo e o que vem dentro desses pacotes, como o SQLCipher e o OpenSSL. O `package.json` sozinho deixaria de fora mais da metade.
- A lista não traz versões, para uma atualização sem mudança de licença não mexer no arquivo. O CI falha se ela ficar velha.

## Regras que os testes precisam cobrir

- O resumo abre por “O que funcionou”, mesmo sem exemplos no período.
- O resumo cabe em uma página A4. Quando há seleção, a prévia avisa e o texto completo traz tudo.
- O PDF tem as linhas da prévia, o texto da família não vira código nele, e o arquivo sai do app também quando compartilhar falha.
- O mesmo resumo dá sempre a mesma página, e a soma do que entrou com o que ficou fora é o total.
- Toda meta ativa sem critério mostra a pergunta no plano e a leva ao resumo.
- Arquivar uma meta não apaga registros nem revisões.
- Um apoio arquivado sai da próxima revisão e continua nas anteriores.
- Uma semana sem resposta aparece como não respondida, e a revisão não mostra porcentagem, soma nem cobrança.
- Editar um registro preserva a versão anterior, com data e hora.
- Desfazer devolve o registro apagado igual, com o histórico. Durante o prazo, depois dele e se o app fechar no meio, nada do registro fica no banco.
- Os filtros do diário valem juntos, também com 1.000 registros, e uma conversa respondida sai das pendências e continua no diário.
- Uma migração mantém todos os registros, e uma que falha não muda nada.
- Uma cópia corrompida, cortada, de uma versão futura ou com senha errada não altera os dados atuais. Uma troca que falha no meio também não.
- Uma cópia de uma versão antiga abre e passa pelas migrações.
- Trocar a localidade muda os termos e não muda registros.
- Todo texto da Ajuda mostra a fonte e a data, abre sem internet e não acusa a escola.
- O banco aberto responde a `PRAGMA cipher_version`, e o projeto nativo gerado liga o SQLCipher.
- Sem a chave ou sem o cofre, o app explica e não altera nada.
- Apagar tudo pede duas confirmações, não deixa banco, chave nem arquivo temporário da família e termina na próxima abertura se o app fechar no meio.
- O modo e o movimento seguem o aparelho ou o que foi fixado, mudam na hora e continuam ao reabrir. Apagar tudo os esquece.
- Com movimento reduzido, no aparelho ou no app, telas e folhas não têm animação.
- A tela Sobre abre sem internet, e a versão dela é a do projeto nativo gerado. O endereço da política e o e-mail são os do site.
- Toda biblioteca do app aparece nas licenças, com o texto.
- Mudar o apelido ou o ano aparece na hora nas telas abertas.
- O projeto Android gerado não pede permissão de notificação.
- As boas-vindas aparecem só sem perfil, e uma falha de leitura não oferece criar outro diário.
- Dia completo é guardado com um toque, uma vez por dia, e pode ser desfeito.
- Com a data de hoje, os seis tipos aparecem sem rolar em 390 × 844, e Hoje não mostra sequência de dias nem cobrança.
- Cada um dos seis tipos é guardado em três passos, só com a data, e leva só os campos dele.
- O texto livre é guardado como foi escrito, e nenhum outro campo é preenchido a partir dele.
- Um registro guardado e um rascunho continuam no banco depois de o app fechar sem aviso.
- Voltar com algo não guardado pergunta antes, e nenhuma tela da fase 2 tem rota.
- Cores, alvos de toque e textos dos componentes seguem as [convenções](../design/conventions/interface.md) nos dois modos.

## Em aberto

| Tema | Por que importa | Status |
|---|---|---|
| Fazer o CI rodar e exigir a verificação na `main` | **O workflow está desativado desde 31/12/2026**, até a cobrança se resolver. Os jobs do GitHub Actions param antes de começar, porque a conta da organização está bloqueada por um problema de cobrança. Por isso, a verificação nunca rodou no GitHub, só no computador de quem abre o pull request, e a `main` ainda não a exige para mesclar. Quem administra a organização resolve a cobrança. Depois vêm ver a verificação passar e falhar e só então exigi-la ([#9](https://github.com/alvyntech/pitoku/issues/9)) | **Open** |
| Tirar os `overrides` de segurança do `package.json` | O `react-native-svg` ainda pede `css-select` 5 e o `@expo/fingerprint`, `minimatch` 10, que têm alertas de segurança. Os `overrides` trocam os dois por versões corrigidas, fora da faixa que os pacotes pedem. Nada disso entra no bundle do app. A cada atualização do Expo ou do `react-native-svg`, conferir com `npm audit` se ainda são necessários. Se o app passar a usar `react-native-svg/css`, testar em aparelho | **Open** |
| Trocar a localidade em Ajustes | A base troca os termos na hora, e um teste com SQLite confere que nenhum registro muda. A escolha na tela entra com a segunda localidade, porque hoje só há o Brasil ([#14](https://github.com/alvyntech/pitoku/issues/14), [#29](https://github.com/alvyntech/pitoku/issues/29)) | **Open** |
| Identificador do app | O projeto usa `com.alvyntech.pitoku` no iOS e no Android. O identificador foi confirmado e o app criado nas duas lojas ([#39](https://github.com/alvyntech/pitoku/issues/39)). | **Decided** |
| Projeto na conta Expo | O `eas.json` está pronto, mas falta criar o projeto na conta e gravar o `projectId` no `app.json`. Sem isso, o EAS não gera builds | **Open** |
| Conferir a chave e o backup em aparelho | O [ADR 0005](../adr/0005-chave-e-backup-do-banco.md) define cada caso, e os testes cobrem a decisão. Falta reinstalar, restaurar e trocar de aparelho de verdade | **Open** |
| Conferir os componentes em aparelho | Os testes cobrem contraste, tamanho mínimo e regras para letra grande. Falta ver a tela interna no Android e no iPhone, com a maior letra, leitor de tela e teclado aberto ([#10](https://github.com/alvyntech/pitoku/issues/10)) | **Open** |
| Percorrer o app com leitor de tela e letra grande | Um teste abre as telas principais e confere papéis, nomes, contraste e o que caberia nos maiores tamanhos de letra, com o layout calculado. Falta fazer os quatro percursos com VoiceOver e TalkBack, pelo [roteiro](../design/conventions/leitor-de-tela.md) ([#30](https://github.com/alvyntech/pitoku/issues/30)) | **Open** |
| Conferir a navegação em aparelho | Os testes cobrem a pergunta antes de sair, com o Expo Router simulado. As abas são do sistema, e os testes só conferem o que o app pede a elas. Falta ver o Voltar do Android, o gesto do iPhone, o TalkBack e o VoiceOver ([#11](https://github.com/alvyntech/pitoku/issues/11)), e também o vidro, a volta ao topo, o fim das telas e a letra grande na barra ([#85](https://github.com/alvyntech/pitoku/issues/85)) | **Open** |
| Conferir a Ajuda em aparelho | Os testes cobrem fonte, data e links, com o navegador simulado. Falta abrir em modo avião, tocar nos links e ouvir a tela com TalkBack e VoiceOver ([#23](https://github.com/alvyntech/pitoku/issues/23)) | **Open** |
| Telefone do MEC e Ministério Público na Ajuda | Ficaram fora. A página do MEC pede uma verificação humana e não foi lida, e cada estado tem o próprio Ministério Público. Entram quando alguém conferir na fonte | **Open** |
| Conferir as boas-vindas em aparelho | Os testes percorrem a tela sobre um SQLite de verdade, sem simulador. Falta medir os 60 segundos com pessoas ([#36](https://github.com/alvyntech/pitoku/issues/36)), o que já é possível, porque o app guarda registros. Falta também ver a tela em modo avião, com leitor de tela, letra grande e teclado aberto ([#15](https://github.com/alvyntech/pitoku/issues/15)) | **Open** |
| Conferir a cópia em aparelho | Os testes guardam e restauram com SQLite e OpenSSL de verdade, sem simulador. Falta compilar com a biblioteca nova, levar uma cópia do iPhone para o Android e de volta, tudo em modo avião, medir a derivação em um celular simples e ver as telas com leitor de tela e letra grande ([#27](https://github.com/alvyntech/pitoku/issues/27)) | **Open** |
| Conferir o apagar tudo em aparelho | Os testes usam um cofre e um disco simulados. Falta ver, no Android e no iPhone, que não sobra arquivo no espaço do app nem chave no cofre, conferir se o sistema guardou imagens de tela com o diário ([ADR 0009](../adr/0009-apagar-tudo-com-marca.md)), fechar o app no meio, repetir em modo avião e ouvir as telas com leitor de tela ([#28](https://github.com/alvyntech/pitoku/issues/28)) | **Open** |
| Conferir os Ajustes em aparelho | Os testes percorrem a tela com o modo, o movimento e o disco simulados. Falta ver, no Android e no iPhone, a troca de modo com o app aberto, o teclado, o calendário e as perguntas do sistema no modo fixado, a abertura com o modo contrário ao do aparelho, as telas sem animação e a folha subindo com o teclado. Falta também confirmar que nenhuma pergunta de notificação aparece e ouvir a tela com leitor de tela ([#29](https://github.com/alvyntech/pitoku/issues/29)) | **Open** |
| Conferir a tela Sobre em aparelho | Os testes simulam o navegador e o app de e-mail. Falta abrir em modo avião, tocar na política e no e-mail, ouvir a tela e as licenças com leitor de tela e comparar a versão com a da loja ([#31](https://github.com/alvyntech/pitoku/issues/31)) | **Open** |
| Licenças do que o Gradle e o CocoaPods baixam | A lista tem o OpenSSL e o Hermes, postos à mão. As outras, como as do AndroidX e as que o React Native usa por dentro, só aparecem ao compilar. Falta gerar a lista delas no primeiro build e completar antes de ir para as lojas | **Open** |
| Conferir Hoje em aparelho | O layout foi calculado, e não visto. Falta ver os seis tipos em uma tela de 390 × 844, o calendário do sistema nos dois modos e a tela com leitor de tela e letra grande ([#16](https://github.com/alvyntech/pitoku/issues/16)) | **Open** |
| Conferir o novo registro em aparelho | Os testes percorrem os seis tipos sobre um SQLite em arquivo, com outra conexão no lugar do app reaberto. Falta fechar o app à força com o banco cifrado, receber uma ligação no meio do texto, ver a volta para Hoje, o teclado, a letra grande e o leitor de tela ([#17](https://github.com/alvyntech/pitoku/issues/17)), e medir os 20 segundos com pessoas ([#36](https://github.com/alvyntech/pitoku/issues/36)) | **Open** |
| Conferir o Diário em aparelho | Os testes conferem os filtros e a consulta com 1.000 registros fictícios em um SQLite sem cifra, e montam a lista sem medir a rolagem. Falta rolar 1.000 registros com o banco cifrado em um celular simples e ver a tela com leitor de tela e letra grande ([#18](https://github.com/alvyntech/pitoku/issues/18)) | **Open** |
| Conferir editar e apagar em aparelho | Os testes percorrem as duas telas sobre um SQLite em arquivo, sem cifra e com a pilha de telas simulada. Falta ver a volta da edição para o registro, o gesto e o Voltar do Android, fechar o app durante o prazo de desfazer com o banco cifrado e ouvir as telas com leitor de tela e letra grande ([#19](https://github.com/alvyntech/pitoku/issues/19)) | **Open** |
| Conferir as metas e os apoios em aparelho | Os testes percorrem a aba sobre um SQLite de verdade, sem simulador. Falta ver a folha com o teclado aberto, a pergunta antes de fechar, letra grande e leitor de tela ([#20](https://github.com/alvyntech/pitoku/issues/20), [#21](https://github.com/alvyntech/pitoku/issues/21)) | **Open** |
| Conferir a revisão semanal em aparelho | Os testes percorrem a tela sobre um SQLite de verdade, sem simulador. Falta ver as respostas com letra grande e ouvir a troca de semana, pelos botões e pelo histórico, com TalkBack e VoiceOver ([#22](https://github.com/alvyntech/pitoku/issues/22)) | **Open** |
| Capturar a rede e revisar a política | A [avaliação de impacto](../privacidade/avaliacao-de-impacto.md) está escrita, a [política](https://pitoku.alvyntech.com/privacidade/) está no ar, e as bibliotecas foram auditadas no código. Falta capturar a rede com um build de lançamento e passar pela revisão jurídica ([#40](https://github.com/alvyntech/pitoku/issues/40), [#41](https://github.com/alvyntech/pitoku/issues/41)) | **Open** |
| Beta e lojas | Apple Developer: organização maarkN Dev Solutions LTDA; Google Play: organização Alvyn Tech. Pitoku existe nas duas lojas com `com.alvyntech.pitoku`. A exigência de pelo menos 12 testadores em teste fechado por 14 dias contínuos se aplica a contas pessoais do Google Play criadas após 13/11/2023, não à conta organizacional usada. Ainda falta definir acessos e verificar credenciais no repositório ([#39](https://github.com/alvyntech/pitoku/issues/39)). | **Open** |

## Testes nas lojas

No TestFlight, o build precisa ser enviado e elegível, com o identificador no perfil de provisionamento; é preciso verificar a documentação de criptografia e exportação aplicável. Até 100 usuários do App Store Connect com acesso ao conteúdo podem testar internamente e até 10.000 pessoas externamente. O primeiro build enviado a um grupo externo passa por revisão; os testes começam após aprovação. Cada build pode ser testado por até 90 dias. Fonte: [TestFlight Overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/).

Fonte para a regra de contas pessoais no Google Play: [https://support.google.com/googleplay/android-developer/answer/14151465?hl=en](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).


## Estimativa

O plano original previa cerca de 220 horas para a fase 1, com 20 horas por semana de uma pessoa, em três idiomas. A v1 em um idioma tende a custar menos, mas isso não foi reestimado.
