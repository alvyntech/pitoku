# Do código ao beta fechado

**Status: Proposed.** O passo a passo do que não é código, na ordem em que convém começar. As regras das lojas e do INPI foram lidas nas páginas oficiais em 31/12/2026. Elas mudam: abra o link antes de cada etapa.

**Este repositório é público.** Credenciais, contratos, contatos e notas de conversas ficam fora dele.

## Por onde começar

| Ordem | O quê | Por que nessa hora | Issue |
|---|---|---|---|
| 1 | [Nome](#1-confirmar-o-nome) | O identificador e a marca não devem mudar depois do envio | [#38](https://github.com/alvyntech/pitoku/issues/38) |
| 2 | [Contas das lojas](#2-preparar-as-contas) | O D-U-N-S pode levar até 30 dias | [#39](https://github.com/alvyntech/pitoku/issues/39) |
| 3 | [Versão local e testes](#3-gerar-e-testar-a-versão-local) | Não depende de conta nenhuma no Android | [#36](https://github.com/alvyntech/pitoku/issues/36) |
| 4 | [Entrevistas](#4-ouvir-famílias-e-professores) | Não dependem do app | [#33](https://github.com/alvyntech/pitoku/issues/33) |
| 5 | [Revisão jurídica](#5-contratar-a-revisão-jurídica) | Convém terminar antes de convidar famílias | [#41](https://github.com/alvyntech/pitoku/issues/41) |
| 6 | [Revisão de linguagem](#6-contratar-a-revisão-de-linguagem) | Os textos já existem | [#34](https://github.com/alvyntech/pitoku/issues/34) |
| 7 | [Beta fechado](#7-abrir-o-beta-fechado) | Precisa das contas e dos testes | [#35](https://github.com/alvyntech/pitoku/issues/35), [#37](https://github.com/alvyntech/pitoku/issues/37) |

Os itens 1, 2, 4, 5 e 6 podem correr ao mesmo tempo.

## 1. Confirmar o nome

- [ ] Buscar “Pitoku”, “Pitoco” e “Petoku” na App Store e no Google Play, com a loja do Brasil
- [ ] Buscar os mesmos nomes na [base de marcas do INPI](https://busca.inpi.gov.br), por nome igual e parecido
- [ ] Olhar as classes 9 (software para baixar), 41 (educação) e 42 (software como serviço)
- [ ] Anotar cada achado com a data, a classe e a situação
- [ ] Decidir: manter ou trocar o nome

Se decidir pedir o registro:

1. Faça o cadastro no e-INPI, no nome de quem será dono da marca. O desconto depende desse cadastro.
2. Emita e pague a GRU **antes** de preencher o pedido.
3. Faça o pedido no e-Marcas. Cada pedido cobre uma classe só: três classes são três pedidos.
4. Acompanhe pela Revista da Propriedade Industrial. Uma exigência sem resposta no prazo encerra o pedido.

Na [página do serviço](https://www.gov.br/pt-br/servicos/solicitar-o-registro-de-marca-de-produto-ou-servico), cada pedido custa R$ 880 com especificação pré-aprovada, ou R$ 440 para quem tem desconto. Com texto livre, custa R$ 1.720 ou R$ 860. Confira a tabela no dia.

## 2. Preparar as contas

**Escolha conta de empresa nas duas lojas, se for possível.** No Google, uma conta pessoal criada depois de 13/11/2023 só publica depois de um [teste fechado com pelo menos 12 pessoas por 14 dias seguidos](https://support.google.com/googleplay/android-developer/answer/14151465).

- [ ] Ver se a empresa já tem número D-U-N-S e, se não tiver, pedir. É de graça, e o Google avisa que [pode levar até 30 dias](https://support.google.com/googleplay/android-developer/answer/13628312)
- [ ] Conferir se o cadastro no D-U-N-S está igual ao da empresa: nome, endereço e telefone
- [ ] Apple: fazer a [inscrição como organização](https://developer.apple.com/br/support/enrollment/). Custa US$ 99 por ano. A Apple não aceita nome fantasia, então a loja mostra a razão social
- [ ] Google: criar a conta de organização no Play Console
- [ ] Confirmar `com.alvyntech.pitoku` nos dois sistemas. **Ele não muda depois do primeiro envio**
- [ ] Criar o app no App Store Connect, o que também reserva o nome
- [ ] Criar o app no Play Console
- [ ] Definir quem tem acesso, com o menor papel que resolve
- [ ] Anotar o tipo de cada conta no [plano técnico](01-plano-tecnico-v1.md#em-aberto)

## 3. Gerar e testar a versão local

O [README](../../README.md#rodar-o-app) diz o que instalar.

```bash
git pull && npm ci

# Desenvolvimento, para o dia a dia
npm run android
npm run ios

# Lançamento, sem as ferramentas de desenvolvimento
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

- [ ] Percorrer o [roteiro de testes](https://github.com/alvyntech/pitoku/issues/77), começando pelo bloco **Dados**
- [ ] Anotar cada problema com o aparelho, a versão do sistema e o passo
- [ ] Repetir com a versão de lançamento os itens que pedem

Use só dados fictícios. O arquivo [diario-ficticio.pitoku](materiais/diario-ficticio.pitoku), com a senha `diario ficticio`, traz 1.000 registros inventados.

## 4. Ouvir famílias e professores

O [roteiro](03-entrevistas.md) e o [termo](04-termo-das-entrevistas.md) estão prontos para revisar.

- [ ] Preencher o termo e pedir que o jurídico leia
- [ ] Criar um lugar privado para contatos, termos e notas
- [ ] Fazer uma conversa de ensaio com alguém de fora da equipe e ajustar o tempo
- [ ] Convidar de 8 a 10 famílias e de 3 a 5 professores
- [ ] Fazer duas ou três conversas por semana e anotar no mesmo dia
- [ ] Reunir os aprendizados em `docs/`, sem nada que identifique alguém
- [ ] Mudar as issues que precisarem mudar

## 5. Contratar a revisão jurídica

- [ ] Procurar alguém com experiência em LGPD de crianças e adolescentes. Pedir exemplos de trabalhos parecidos
- [ ] Mandar o material:
  - [avaliação de impacto](../privacidade/avaliacao-de-impacto.md)
  - [política de privacidade](https://pitoku.alvyntech.com/privacidade/)
  - [lista de bibliotecas](../privacidade/bibliotecas.md)
  - [resumo de exemplo](../prototype/materiais/resumo-exemplo.pdf)
  - [termo das entrevistas](04-termo-das-entrevistas.md) e [fichas das lojas](05-fichas-das-lojas.md)
- [ ] Pedir um parecer escrito que responda:
  1. O app e o beta atendem ao art. 14 da LGPD, que trata de crianças e adolescentes?
  2. O ECA Digital se aplica a um app sem conta, anúncio nem contato entre pessoas?
  3. O Pitoku fica fora do que a Anvisa trata como software médico?
  4. É preciso nomear um encarregado de dados, ou basta o canal de contato?
  5. Quais prazos usar para apagar e-mails, contatos e notas do beta?
  6. O que muda no termo, na política e nas fichas?
- [ ] Transformar cada ajuste obrigatório em issue

Um bloqueio sem saída na arquitetura atual é um dos [critérios de parada do PRD](../prd-pitoku.md#93-critérios-de-parada-pivotar-ou-estacionar).

## 6. Contratar a revisão de linguagem

- [ ] Convidar dois adultos autistas ou com TDAH, com pagamento combinado antes. Quem já revisa textos ou cuida de um estudante com PEI ajuda mais
- [ ] Mandar os textos de `src/locales/pt-BR/`, em um documento fácil de comentar, e as telas do app
- [ ] Pedir que marquem o que soa como cobrança, julgamento, confusão ou excesso, e quanto incomoda: impede, atrapalha ou detalhe
- [ ] Responder a todo comentário, mesmo quando a decisão for não mudar
- [ ] Levar as regras novas para as [convenções da interface](../design/conventions/interface.md#tom)

## 7. Abrir o beta fechado

**Antes de convidar famílias, convém ter o parecer jurídico.** O app fala de crianças, e o beta põe registros de verdade nele. Até lá, use o teste interno das lojas com a própria equipe e dados fictícios.

### Gerar os arquivos

O `eas.json` já tem os perfis. Falta ligar o projeto a uma conta Expo:

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                 # grava o projectId no app.json: faça o commit
npx eas-cli@latest build --profile production --platform all
```

As credenciais ficam no EAS, nunca no repositório.

### Google Play

- [ ] Subir o `.aab` no Play Console. A Expo pede que o [primeiro envio seja manual](https://docs.expo.dev/submit/android/)
- [ ] Começar pelo **teste interno**, com até [100 pessoas](https://support.google.com/googleplay/android-developer/answer/9845334), sem a ficha completa
- [ ] Preencher a [ficha e as declarações](05-fichas-das-lojas.md). O teste fechado exige isso
- [ ] Criar o **teste fechado** e a lista de e-mails das famílias
- [ ] Em conta pessoal, manter pelo menos 12 pessoas inscritas por 14 dias seguidos. Quem sai e volta recomeça a contagem dela

### App Store

- [ ] Confirmar a resposta de [criptografia](05-fichas-das-lojas.md#criptografia), que já vai no app
- [ ] [Conferir o arquivo final](../privacidade/bibliotecas.md#o-arquivo-final-do-iphone)
- [ ] Enviar com `npx eas-cli@latest submit --platform ios`
- [ ] Conferir que o envio não trouxe pergunta de criptografia nem e-mail da Apple sobre privacidade
- [ ] Testar primeiro com a equipe, como teste interno
- [ ] Criar um grupo externo e preencher a descrição do teste e o contato. A Apple [revisa a primeira versão](https://developer.apple.com/testflight/) antes de liberar
- [ ] Convidar por **link**, com limite de vagas. Assim o nome e o e-mail da família não aparecem para nós

### Durante o beta

- [ ] Explicar o que a loja mostra para nós, como diz a [política](https://pitoku.alvyntech.com/privacidade/)
- [ ] Pedir que cada família guarde uma cópia com senha já no primeiro dia
- [ ] **Enviar uma versão nova ao TestFlight antes de 90 dias.** Depois disso, a antiga para de abrir
- [ ] Pedir que ninguém mande captura com o diário. Se chegar uma, apagar
- [ ] Perguntar as métricas em um formulário voluntário, sem medir uso pela loja
- [ ] Decidir pelos [critérios do PRD](../prd-pitoku.md#9-validação-métricas-e-critérios-de-parada): publicar, ajustar ou parar
