# Conferir o app com leitor de tela e letra grande

Roteiro para quem tem um iPhone ou um Android com o app instalado. **Ninguém o percorreu ainda:** o que está pronto foi conferido no código e em testes, sem aparelho ([#30](https://github.com/alvyntech/pitoku/issues/30)).

Use dados fictícios. Se já houver um diário no aparelho, guarde uma cópia antes.

## Antes de começar

| | iPhone | Android |
|---|---|---|
| Ligar o leitor de tela | Ajustes › Acessibilidade › VoiceOver | Configurações › Acessibilidade › TalkBack |
| Ir ao próximo item | Deslizar para a direita | Deslizar para a direita |
| Ativar | Dois toques | Dois toques |
| Voltar | Um Z com dois dedos | Deslizar para baixo e para a esquerda |
| Maior letra | Ajustes › Acessibilidade › Tela e Tamanho do Texto › Texto Maior, com os tamanhos maiores ligados | Configurações › Tela › Tamanho da fonte, no máximo |

Deixe o aparelho em português do Brasil. Anote o modelo, a versão do sistema e a do app. Os nomes dos menus mudam um pouco entre versões.

## Os quatro percursos

Faça cada um só pelo leitor de tela, com a cortina de tela ligada ou sem olhar. O percurso passa se terminar sem ajuda.

### 1. Boas-vindas

1. Abra o app sem diário. O primeiro item lido é o título, e não o desenho.
2. Toque em **Abrir diário** sem preencher nada. O erro é lido, e o foco vai para o apelido.
3. Escreva o apelido. Volte ao campo: o leitor diz **Apelido** e também o que você escreveu.
4. Escolha o ano na folha. Ela não deixa sair para a tela de trás, e, ao fechar, o foco volta para perto do botão do ano.
5. Abra o diário.

### 2. Registro

1. Em Hoje, ative **Dia completo**. A confirmação é lida sozinha. Chegue ao **Desfazer** e use.
2. Ative **Registrar** e depois **Conversa**. Mude a data, o meio e quem participou.
3. Marque **Aguardando resposta**. O leitor diz se está marcada, em português.
4. Escreva uma frase e tente sair com o gesto de voltar. A pergunta aparece e é lida.
5. Guarde. Abra o registro, marque como respondida, edite e apague. Use **Desfazer**.

### 3. Plano

1. Adicione uma meta sem critério e um apoio a partir de um exemplo.
2. Arquive a meta e desfaça. O botão diz de qual meta é.
3. Abra **Revisar apoios** e responda. Dá para saber a que apoio cada **Sim** pertence.
4. Troque de semana. A semana nova é lida.

### 4. Resumo

1. Mude o período e tire uma seção. O que mudou é lido.
2. Percorra a folha: o leitor lê o cabeçalho, cada seção e o rodapé, e não linha por linha.
3. Abra **Ver o texto completo** e copie. **Texto copiado** é lido.
4. Esconda um item e mostre de novo.
5. Compartilhe em PDF e volte ao app.

## Dúvidas que só o aparelho responde

- **Primeira leitura:** ao abrir uma tela, o que é lido antes, o título ou **Voltar**?
- **Cabeçalho:** **Ajustes**, **Registrar**, **Filtrar registros** e **Compartilhar** são lidos como botões, com o nome em português? E **Voltar**, nos dois sistemas?
- **Abas:** o leitor diz o nome, a posição e qual está aberta, em português, nos dois sistemas?
- **Voltar ao topo:** tocar na aba aberta sobe a tela nas quatro abas, também no Diário? Dentro de Ajustes, volta primeiro à aba?
- **Vidro do iPhone:** no iOS 26, o conteúdo passa por baixo da barra? Com **Reduzir Transparência**, os nomes das abas continuam legíveis, no modo claro e no escuro?
- **Fim das telas:** no iPhone, a última linha de cada aba sobe acima da barra, e o aviso com **Desfazer** fica inteiro entre o conteúdo e ela? Veja também em um iPhone antes do iOS 26 e em um iPad, que põe as abas no alto.
- **Folhas no iPhone:** uma folha aberta em uma aba, como a de filtrar, termina sem espaço sobrando embaixo?
- **Título grande no iPhone:** ele encolhe ao rolar nas quatro abas, também no Diário, que é uma lista longa?
- **iPhone antes do iOS 26:** ao rolar, o título e os botões do alto continuam fáceis de ler, no modo claro e no escuro?
- **Título no Android:** o TalkBack lê o título do cabeçalho como título, e dá para chegar a ele pela navegação por títulos?
- **Gesto da borda no iPhone:** ele volta de Ajustes, de Ajuda e de um registro?
- **Link direto:** com o app fechado, `pitoku://settings` e `pitoku://new-entry` abrem com a aba embaixo?
- **Compartilhar:** pelo botão do alto, o compartilhamento do sistema abre por cima da folha com o aviso?
- **Gesto de voltar no iPhone:** o Z com dois dedos fecha uma folha e uma tela aberta por cima das abas, como um registro? Com texto não guardado, a pergunta aparece?
- **Avisos no Android:** o TalkBack lê a mensagem que já nasce escrita, como “Dia completo guardado.”?
- **Grupos no Android:** o nome de uma lista de opções é lido uma vez, e não duas?
- **Interruptor no iPhone:** as opções de marcar são lidas como botão de alternância, com ativado ou desativado?
- **Linhas de grupo:** a linha é lida uma vez, com o nome e o valor? Na de ligar e desligar, o leitor para só na linha, e não também no interruptor?
- **Linhas com teclado físico no Android:** o foco para uma vez em cada linha de ligar e desligar, ou também no interruptor?
- **Interruptor com movimento reduzido:** com **Reduzido** só em Ajustes, o interruptor do sistema ainda desliza? Se sim, anote a exceção nas [convenções](interface.md).
- **Calendário:** dá para escolher um dia? No iPhone em modo escuro, o dia escolhido tem contraste?
- **Alcance:** com uma mão só, dá para tocar em **Registrar** no alto? Os seis tipos continuam no meio de Hoje por causa disso.
- **Teclado:** com o teclado aberto, o campo e o botão de guardar continuam ao alcance?

## Letra no maior tamanho

Repita os percursos sem o leitor de tela, com a maior letra, em pé e deitado, no modo claro e no escuro.

- Nenhum texto termina no meio. Uma palavra longa pode ir para a linha de baixo, mas não sumir.
- Com um aviso na tela, dá para rolar o conteúdo, rolar o aviso e chegar ao **Desfazer**.
- As quatro abas estão à vista, com o nome inteiro, e **Registrar** está no alto. No Android, o nome cresce e a barra é do sistema: veja se ele cabe. No iPhone, o nome não cresce: veja se segurar o dedo na aba o mostra maior.
- O título do cabeçalho pode terminar no meio, porque o sistema usa uma linha só. Anote em quais telas isso acontece.
- A folha da prévia é pequena de propósito. **Ampliar a folha** e **Ver o texto completo** resolvem.

Por fim, ligue os tons de cinza do aparelho. Continua dando para saber qual aba está aberta, também em Plano e antes do iOS 26, qual opção está marcada, o que aguarda resposta e onde há erro.

## Anotar o resultado

Comente na [#30](https://github.com/alvyntech/pitoku/issues/30) o aparelho, o percurso e o passo que travou, com o que o leitor disse. Sem gravação nem captura com dados de uma criança.
