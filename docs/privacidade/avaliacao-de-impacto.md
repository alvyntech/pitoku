# Avaliação de impacto à privacidade

O que o Pitoku guarda sobre uma criança, por onde isso pode sair do aparelho e o que fazemos a respeito. Segue o conteúdo mínimo do relatório de impacto da LGPD ([art. 38](https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html)) e as [orientações da ANPD](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/relatorio-de-impacto-a-protecao-de-dados-pessoais-ripd).

- **Situação:** primeira versão, de 26/12/2026, revista em 31/12/2026 com o PDF da reunião e com o mapa conferido coluna por coluna. O app ainda não está nas lojas nem com famílias.
- **Ainda não revisada por advogado.** É o que a [#41](https://github.com/alvyntech/pitoku/issues/41) vai fazer. As [perguntas](#perguntas-para-a-revisão-jurídica) estão no fim.
- **De onde veio:** leitura do código, testes automáticos e projetos nativos gerados. Nada aqui foi visto em um aparelho, e o que falta está em [O que falta conferir](#o-que-falta-conferir).

## Resumo

- O diário fica em um banco cifrado, só no aparelho. Não há conta, servidor nem medição de uso, e a Alvyn Tech não recebe o diário.
- Os dados saem apenas quando a família manda: em uma cópia cifrada ou no resumo da reunião, como PDF ou como texto copiado.
- O maior risco está depois da saída. O PDF e o texto não têm senha, e quem os receber pode repassar.
- No beta, a Apple e o Google mandam para a Alvyn Tech dados das pessoas que testam. É a única parte em que recebemos dados por causa do app.

## Por que avaliar

O diário fala de uma criança ou de um adolescente, e o texto livre pode trazer saúde e deficiência, que a LGPD trata como dados sensíveis (art. 5º, II). O PRD também promete uma coleta mínima e uma família no controle. A avaliação confere se o código cumpre isso.

## De quem são os dados

| Pessoa | O que o Pitoku pode ter sobre ela |
|---|---|
| Estudante | Apelido, ano escolar, plano escolar e o que aconteceu na escola |
| Família | O que escreve sobre si nos registros |
| Equipe da escola, colegas | Um papel, como “direção”. O app pede para não usar nomes, mas o texto é livre |
| Quem testa o beta | E-mail, aparelho e falhas, pela loja |
| Quem escreve para a gente ou visita o site | E-mail e mensagem. No site, o endereço de IP |

## Mapa dos dados

### No banco do aparelho

Tudo fica em `pitoku.db`, cifrado com SQLCipher ([ADR 0002](../adr/0002-banco-cifrado-com-sqlcipher.md)). As colunas estão no [diagrama do banco](../diagrams/database.md).

| Tabela | O que guarda | Para quê | Até quando |
|---|---|---|---|
| `perfil` | Apelido, ano escolar, país e quando o diário foi criado | Reconhecer o diário e usar as palavras certas | Apagar tudo ou trocar por uma cópia |
| `meta` | A meta e o critério, copiados do plano, se foi arquivada e quando foi guardada | Lembrar o que foi combinado | Apagar tudo ou trocar por uma cópia. Sair do plano só arquiva |
| `apoio` | O apoio combinado com a escola, se foi arquivado e quando foi guardado | O mesmo | Apagar tudo ou trocar por uma cópia. Sair do plano só arquiva |
| `revisao_semanal` | Sim, Em parte, Não ou Não sei, por apoio e semana | Ver o que aconteceu com cada apoio | A família tirar a resposta, Apagar tudo ou trocar por uma cópia |
| `registro` | Tipo, data, horas fora, papel, meio da conversa, resposta pendente, dia da resposta, apoio que ajudou, texto livre e quando foi guardado | O diário | A família apagar o registro ou desfazer logo depois de guardar, Apagar tudo ou trocar por uma cópia |
| `registro_versao` | Como o registro era antes de cada edição e quando foi mudado | Não perder o que já foi escrito | O registro ser apagado, Apagar tudo ou trocar por uma cópia |
| `rascunho` | O registro que está sendo escrito | Não perder o texto se o app fechar | Guardar, sair sem guardar, Apagar tudo ou trocar por uma cópia |

As linhas têm também códigos sorteados, que ligam uma tabela à outra. Eles não saem do aparelho, a não ser dentro da cópia cifrada.

**Trocar por uma cópia** é o que **Trazer uma cópia** faz: apaga o diário deste aparelho e põe o da cópia no lugar, com o que ela tiver.

**O que o app não pede:** nome completo, data de nascimento, documento, foto, laudo, diagnóstico, nome da escola, e-mail, telefone ou localização. Nada impede que a família escreva isso no texto livre.

### Fora do banco, no aparelho

| O quê | Onde | Protegido? | Até quando |
|---|---|---|---|
| Chave do banco | Cofre do sistema (Keychain ou Keystore) | Sim. No iPhone, só com a tela desbloqueada | Apagar tudo. No iPhone, pode sobreviver a apagar o app |
| Última cópia compartilhada | Pasta temporária do app | Sim, pela senha da cópia | A próxima cópia, Apagar tudo, ou quando o sistema limpar |
| Cópia escolhida em **Trazer uma cópia** | No iPhone, pasta temporária do app | Sim, pela senha da cópia | Apagar tudo, ou quando o sistema limpar |
| PDF da reunião | Pasta temporária do app | Sem cifra própria. Só a do aparelho | Fechar a folha de compartilhamento. No Android, um minuto depois de voltar ao app. Se o app fechar antes, a próxima vez que abrir |
| Texto do resumo, se a família copiar | Área de transferência do sistema | Não. O teclado e o app em uso podem ler | Copiar outra coisa, ou quando o sistema limpar |
| Marca de que é preciso apagar tudo | Ao lado do banco | Não tem dado da família | O fim do apagar tudo |
| Modo claro ou escuro e movimento, escolhidos em Ajustes | `pitoku.aparencia.json`, ao lado do banco e fora do backup | Sem cifra. Não tem dado do diário | Apagar tudo |
| No Android, a permissão para usar o arquivo escolhido em **Trazer uma cópia** ou a pasta de **Salvar em uma pasta** | Sistema | Não tem texto do diário. Liga o app a um arquivo ou a uma pasta | Limpar os dados do app nas configurações do Android. **Continua depois de Apagar tudo** ([ADR 0009](../adr/0009-apagar-tudo-com-marca.md)) |
| Cor de fundo | Preferências do app | Não tem dado da família | Desinstalar |
| Imagem da última tela | Área do sistema | **Não sabemos.** Pode mostrar o diário | O sistema decide |

A senha da cópia não é guardada em lugar nenhum.

### Os caminhos para fora

```mermaid
flowchart LR
    subgraph Aparelho
        B[("Diário, cifrado")]
        C["Cópia .pitoku, com senha"]
        P["PDF da reunião, sem senha"]
        X["Texto do resumo, copiado"]
        N["Navegador"]
    end
    B -->|a família cria a cópia| C
    B -->|a família compartilha| P
    B -->|a família copia| X
    C -->|pasta ou folha de compartilhamento| F["Onde a família escolher"]
    P -->|folha de compartilhamento ou papel| E["Escola e quem mais receber"]
    X -->|colar em outro app| E
    N -->|só o endereço da página| G["Sites oficiais da Ajuda e a nossa política"]
```

| Caminho | O que sai | Quem recebe | Quem decide |
|---|---|---|---|
| [Cópia cifrada](#cópia) | O diário inteiro, cifrado | O lugar ou app escolhido | A família |
| [PDF da reunião](#pdf-da-reunião) | O resumo do período, legível | A escola e quem mais a família quiser | A família |
| [Texto do resumo](#pdf-da-reunião), copiado | O mesmo, com todos os itens | O app onde a família colar, e o teclado | A família |
| [Backup do sistema](#backup-do-sistema) | Nada do diário | Ninguém | O app impede |
| Links da Ajuda e da política | O endereço da página e o que todo site recebe, como o IP. Nada do diário | Os sites oficiais ou o nosso | A família, ao tocar |
| E-mail, na tela Sobre | O que a família escrever. O app só preenche o nosso endereço | A Alvyn Tech | A família, ao enviar |
| [Lojas e beta](#beta) | Dados de quem instala e falhas. Não o diário | Apple, Google e, por elas, a Alvyn Tech | A loja e as opções do aparelho |

Não há outro caminho no código. As bibliotecas estão em [uma página própria](bibliotecas.md).

## Cópia

O arquivo `.pitoku` leva o diário inteiro, inclusive versões antigas e rascunho. É cifrado com AES-256-GCM, e a chave sai da senha com scrypt ([ADR 0008](../adr/0008-formato-da-copia-cifrada.md)).

| Risco | O que já fazemos | O que resta |
|---|---|---|
| Alguém consegue o arquivo e testa senhas sem parar | Senha de 10 caracteres ou mais, e uma conta cara por tentativa | Uma senha fácil continua fraca. O app não mede a força |
| O arquivo mostra que existe um diário | O nome traz só o dia, sem o apelido | Dá para ver que é do Pitoku, o dia e o tamanho aproximado |
| A família esquece a senha e perde o diário | A tela avisa antes de criar | Não há recuperação, de propósito |
| A cópia continua existindo depois de Apagar tudo | A tela diz que o que saiu do app não é alcançado | Cabe à família apagar |
| Uma cópia alterada troca o diário por outro | O selo é conferido, e o conteúdo é validado antes da troca | Baixo |

## PDF da reunião

É o caminho de maior risco, porque o documento é legível e feito para ser entregue. O PDF sai em **Compartilhar em PDF**, na aba Reunião. O texto completo pode ser copiado. O funcionamento está no [plano técnico](../drafts/01-plano-tecnico-v1.md#o-pdf-e-o-texto).

| Risco | O que já fazemos | O que resta |
|---|---|---|
| A família manda mais do que queria | O PDF tem as mesmas linhas da prévia, com o período, as seções e os itens escolhidos por ela | O texto completo leva também o que não coube na folha. A tela o mostra inteiro antes de copiar |
| Alguém repassa o arquivo ou o texto | A tela avisa, antes de compartilhar, que o PDF não tem senha | Depois da entrega, não há como desfazer |
| O PDF fica esquecido no aparelho | O app o apaga depois de compartilhar, também quando falha, e limpa a pasta antes de cada um e ao abrir. O Apagar tudo confere se sobrou um `.pdf` | No Android, ele fica um minuto a mais. O que a família salvar fora do app é dela |
| O nome do arquivo expõe a criança | O nome traz só o dia | Dentro da folha, o apelido aparece |
| O texto da família vira código dentro da página | Todo texto é escapado, e um teste tenta injetar código. A página não tem script nem endereço e barra os dois | Baixo |
| Aparece o nome de um colega ou professor | O app mostra papéis e pede para reler antes de mandar | O texto é livre |
| Outro app lê o texto copiado | Ele não aparece no aviso do Android nem vai para os outros aparelhos da Apple | O teclado e o app em uso podem ler. O Apagar tudo não limpa a área de transferência |

Tudo isso foi conferido por testes e pela leitura do código. Falta ver em um aparelho.

## Backup do sistema

O diário fica fora do backup, para que a promessa “só neste aparelho” valha também para o iCloud e o Google ([ADR 0005](../adr/0005-chave-e-backup-do-banco.md)).

| Sistema | O que impede | O que resta |
|---|---|---|
| Android | `allowBackup` desligado e regras que excluem tudo da nuvem e da passagem direta | Uma marca pode ter uma ferramenta própria que ignore as regras |
| iPhone | A pasta do banco é marcada como fora do backup a cada abertura. A chave não vale em outro aparelho | Se a marcação falhar, o app abre assim mesmo. O backup levaria o arquivo cifrado, que não abre sem a chave |

O preço é alto: quem perde o celular sem uma cópia perde o diário. O app diz isso em Ajustes e ao guardar a cópia.

## Beta

O beta fechado prevê de 30 a 50 famílias por 8 a 12 semanas ([PRD, seção 9](../prd-pitoku.md#9-validação-métricas-e-critérios-de-parada), [#37](https://github.com/alvyntech/pitoku/issues/37)). O diário continua no aparelho. O que muda é que as lojas mostram à Alvyn Tech dados de quem testa.

| Onde | O que recebemos | Fonte |
|---|---|---|
| TestFlight | Nome e e-mail de quem foi convidado por e-mail, aparelho, sistema, idioma, número de sessões e falhas. Quem testa **não pode desligar** o envio de falhas e uso. A Apple guarda os comentários por um ano | [Apple](https://www.apple.com/legal/privacy/data/en/test-flight/) |
| TestFlight, ao mandar um comentário | O texto e a captura de tela, que **pode mostrar o diário** | [Apple](https://www.apple.com/legal/privacy/data/en/test-flight/) |
| Google Play | Os e-mails, se o convite for por lista. As falhas, só de quem aceitou enviar dados de diagnóstico | [Convites](https://support.google.com/googleplay/android-developer/answer/9845334), [falhas](https://support.google.com/googleplay/android-developer/answer/9844486) |
| Conversas e formulários | O que a família contar | PRD, seção 9.2 |

**Propostas para o beta.** Dependem de quem conduz a [#37](https://github.com/alvyntech/pitoku/issues/37) e da revisão jurídica:

- No iPhone, convidar pelo link público. Assim o nome e o e-mail não aparecem para nós.
- No convite, dizer o que a Apple e o Google enviam e pedir que ninguém mande captura de tela com o diário.
- Medir por conversa e por contagem que a família lê em voz alta. Não pedir a cópia, o PDF nem o diário.
- Guardar contatos e anotações longe do repositório, sem nome de criança, e apagar em um prazo dito no convite.
- Se chegar uma captura ou um texto com dados de uma criança, apagar e avisar quem enviou.
- Não entregar o build de desenvolvimento, que [usa a rede](bibliotecas.md#o-que-é-só-de-desenvolvimento).

**Falhas podem levar texto?** O relato de uma falha traz a mensagem do erro. O app não repassa os erros do banco nem os da leitura da cópia, que poderiam trazer um trecho do diário. Não conferimos um relato de verdade.

## Site e e-mail

- **Site:** sem script, cookie nem medição. A Cloudflare fica na frente do servidor e recebe o IP de quem visita, como em qualquer site. Ela também pede que o navegador avise de falhas de conexão (cabeçalho `NEL`). A configuração do nosso servidor não liga o registro de acessos. Isso foi lido na configuração, e não na máquina.
- **E-mail:** quem escreve para `contato@alvyntech.com` manda o endereço e o que quiser contar. Serve só para responder. O prazo para apagar ainda não foi definido.

## O que o Pitoku não controla

| O quê | Por que importa | O que dizemos |
|---|---|---|
| Teclado do aparelho | Alguns teclados aprendem ou enviam o que é digitado. O campo da senha pede para não corrigir, mas a nota usa o teclado normal | A política avisa |
| Imagem da tela em apps recentes | Pode mostrar um registro | A política avisa. Cobrir a tela é uma opção no [ADR 0009](../adr/0009-apagar-tudo-com-marca.md) |
| Aparelho desbloqueado na mão de outra pessoa | O app não tem senha própria | A política avisa |
| Aparelho invadido ou com root | Quem controla o sistema pode ler a tela e o cofre | Fora do nosso alcance |
| Dados da loja sobre instalação | Apple e Google sabem quem instalou | A política avisa |

## Riscos e medidas

A gravidade e a chance são uma estimativa da equipe, com as medidas de hoje. O jurídico e as famílias podem mudar.

| Risco | Gravidade | Chance | Medida principal | Estado |
|---|---|---|---|---|
| O PDF chega a quem não devia | Alta | Média | Prévia, escolha das seções e aviso | Feito, falta aparelho |
| Outra pessoa abre o app em um celular desbloqueado, inclusive o próprio jovem ou alguém com quem há conflito | Alta | Média | Bloqueio do aparelho. Uma trava própria não está na v1 | Aceito por ora. Perguntar às famílias no beta |
| Uma captura do beta mostra o diário | Alta | Média | Pedir que não enviem e apagar o que chegar | Proposta |
| Perda do diário com o celular | Média | Média | Cópia com senha e avisos | Feito |
| A tela em apps recentes mostra um registro | Média | Média | Conferir em aparelho e, se preciso, cobrir a tela | Aberto |
| Nome de outra criança no texto livre | Média | Média | Papéis no lugar de nomes e lembrete ao lado do campo | Feito |
| Uma biblioteca nova passa a enviar dados | Alta | Baixa | Lista conferida por teste, ADR 0001 e captura de rede antes de cada envio às lojas | Feito, menos a captura |
| Um arquivo sem cifra no aparelho | Alta | Baixa | O app confere a cifra a cada abertura e recusa abrir sem ela | Feito |
| Sobrar dado depois de Apagar tudo | Alta | Baixa | Marca que continua na próxima abertura, e a chave sai primeiro ([ADR 0009](../adr/0009-apagar-tudo-com-marca.md)) | Feito, falta aparelho |
| O registro virar perfil ou nota da criança | Alta | Baixa | O app não interpreta nem pontua ([ADR 0003](../adr/0003-registrar-sem-interpretar.md)) | Feito |

## Controle da família

| Direito | Como a família exerce |
|---|---|
| Ver e corrigir | No app. O apelido e o ano escolar mudam em Ajustes. Um registro é corrigido na tela dele, que também mostra as versões anteriores |
| Levar embora | **Guardar uma cópia**. O arquivo só abre no Pitoku |
| Apagar | **Apagar tudo**, sem pedir a ninguém. Não temos o que apagar do nosso lado. **Apagar registro** tira do banco, na hora, o registro e as versões anteriores. Dá para desfazer até sair da tela ou fechar o aviso; até lá, o que saiu fica só na memória do app. Em Hoje, **Desfazer** logo depois de guardar segue a mesma regra, e guardar outro registro também encerra o prazo. **Se o diário não abrir**, Ajustes também não abre. Se o motivo for a chave ausente, o arquivo danificado ou sem cifra, a tela de falha deixa apagar e começar de novo ou trazer uma cópia, com duas confirmações ([ADR 0005](../adr/0005-chave-e-backup-do-banco.md)). Nos outros casos, a saída é tentar de novo, atualizar o app ou desinstalar |
| Perguntar ou pedir algo sobre e-mail e beta | `contato@alvyntech.com` |

O jovem também tem direitos sobre o que se escreve dele. A v1 é usada pela família e não tem um espaço dele: a Voz do jovem é da fase 2.

## O que falta conferir

- [ ] Captura de rede com um build de lançamento, no Android e no iPhone ([como fazer](bibliotecas.md#a-captura-de-rede))
- [ ] As permissões no manifesto final do build de lançamento do Android ([quais esperamos](bibliotecas.md#permissões-no-android))
- [x] Publicar a política e ver que abre sem script nem cookie. Conferido em 31/12/2026
- [ ] Backup e troca de aparelho de verdade, nos dois sistemas
- [ ] O que sobra depois de Apagar tudo, e a imagem em apps recentes ([#28](https://github.com/alvyntech/pitoku/issues/28))
- [ ] No Android, a permissão do arquivo ou da pasta escolhida: ver que ela continua depois de Apagar tudo e sai ao limpar os dados do app ou ao desinstalar. Só lemos o código do `expo-file-system` e, para a limpeza dos dados, o do Android
- [ ] Um relato de falha de verdade, para ver se traz texto do diário
- [ ] Em um Android e em um iPhone: o PDF compartilhado chega inteiro ao outro app e depois sai da pasta temporária ([#26](https://github.com/alvyntech/pitoku/issues/26))
- [ ] Ver o link da política abrir a página, em um aparelho. Ele já está na tela Sobre, e a página está no ar. A [Apple](https://developer.apple.com/app-store/review/guidelines/#5.1.1) e o [Google](https://support.google.com/googleplay/android-developer/answer/10144311) exigem esse link ([#31](https://github.com/alvyntech/pitoku/issues/31))
- [ ] Definir quem responde pela privacidade, o nome completo da empresa na política e os prazos do e-mail e do beta

## Perguntas para a revisão jurídica

1. O diário fica no aparelho, e a família o usa para fins particulares. A Alvyn Tech é controladora desses dados, ou só dos do e-mail, do site e do beta (LGPD, art. 4º, I, e art. 5º, VI)?
2. No beta, que consentimento e que aviso são necessários, considerando o art. 14 da LGPD?
3. O [ECA Digital](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm), em vigor desde 17/03/2026, vale para um app usado por adultos sobre uma criança? O que ele pede de um app sem conta, sem anúncio e sem perfil de comportamento?
4. A política precisa de CNPJ, encarregado ou outro texto?
5. O PDF levado à escola pede algum aviso no próprio documento?
6. O registro factual fica mesmo fora das regras da Anvisa para software de saúde?

## Quando rever

Antes de cada envio às lojas, e sempre que entrar um dado, uma biblioteca nativa, um caminho para fora do aparelho ou um recurso da fase 2. Um servidor, como o da sincronização, pede uma avaliação nova.
