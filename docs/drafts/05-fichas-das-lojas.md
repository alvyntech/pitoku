# Fichas da App Store e do Google Play

**Status: Proposed.** Textos e respostas da [#42](https://github.com/alvyntech/pitoku/issues/42), prontos para copiar. Nada foi preenchido nas lojas, e nenhum advogado revisou.

As fichas descrevem só o que o app já faz. Elas não prometem resultado nem direito garantido e não usam “terapia”, “tratamento” ou “laudo”.

## Textos

| Campo | Texto | Usa | Limite |
|---|---|---|---|
| Nome, nas duas lojas | Pitoku: diário do PEI | 21 | 30 |
| Subtítulo, App Store | Da escola para a reunião | 24 | 30 |
| Descrição curta, Google Play | Anote como foi na escola e leve uma página para a reunião. Sem conta e offline. | 79 | 80 |
| Palavras-chave, App Store | `PEI,PAEE,AEE,plano escolar,educação especial,inclusão,reunião,escola,diário,registro,metas` | 95 bytes | 100 bytes |

Na App Store, letra com acento conta como dois bytes nas palavras-chave.

O nome depende da [#38](https://github.com/alvyntech/pitoku/issues/38). Se “Pitoku” sozinho estiver livre, dá para usar só ele. “Autismo” e “TDAH” ficaram fora das palavras-chave: o app não é sobre um diagnóstico. **Confirme com o jurídico e com quem revisar a linguagem.**

**Descrição, nas duas lojas** (1181 de 4.000 caracteres)

> O Pitoku é o diário da família que acompanha um PEI, o plano educacional individualizado. Você anota o que aconteceu e o que ajudou. Ele junta tudo em uma página para a conversa com a escola.
>
> NO DIA A DIA
> • Guarde um dia completo com um toque
> • Anote dias encurtados, pedidos para ficar em casa, incidentes, conversas e o que funcionou
> • Só a data é obrigatória, e uma frase já basta
> • Veja quais conversas ainda aguardam resposta
>
> O PLANO À MÃO
> • Copie as metas e os apoios combinados com a escola
> • Se uma meta não diz como saber que foi alcançada, ela vira uma pergunta para a reunião
> • Marque, por semana, quais apoios aconteceram
>
> NA REUNIÃO
> • Escolha o período e o que incluir
> • Leve uma folha A4 que começa sempre pelo que funcionou
> • Compartilhe em PDF ou copie o texto
>
> O DIÁRIO É DA SUA FAMÍLIA
> • Sem conta, sem anúncio e sem medição de uso
> • Tudo fica cifrado no seu aparelho e funciona sem internet
> • Guarde uma cópia com senha para trocar de celular
> • Apague tudo quando quiser
>
> O Pitoku não dá nota à escola, não diz se algo é ilegal e não faz diagnóstico. É uma ferramenta de organização da família. Não substitui a escola, a equipe clínica nem orientação jurídica.

**Novidades da primeira versão**

> Primeira versão do Pitoku. Conte para a gente o que ajudou e o que atrapalhou: contato@alvyntech.com

**Endereços**

| Campo | Valor |
|---|---|
| Política de privacidade | <https://pitoku.alvyntech.com/privacidade/> |
| Site e suporte | <https://pitoku.alvyntech.com> |
| E-mail | contato@alvyntech.com |

## Textos do beta

**TestFlight, descrição do teste**

> O Pitoku é um diário para famílias que acompanham um PEI. Neste teste, queremos saber se ele ajuda a anotar o dia a dia e a preparar uma reunião de verdade.
>
> Comece criando o diário com um apelido e o ano escolar. Guarde um registro, copie uma meta do plano e veja o resumo na aba Reunião.
>
> Logo no primeiro dia, guarde uma cópia com senha em Ajustes. Ao mandar um comentário, não envie captura de tela com o diário.

**O que testar**

> Guardar os seis tipos de registro, encontrar um deles no Diário, preparar o resumo, compartilhar o PDF e guardar uma cópia.

**Notas para quem analisa o app, nas duas lojas**

> O app não tem conta nem login. Na primeira abertura, escreva qualquer apelido, escolha um ano escolar e toque em “Abrir diário”. Tudo funciona sem internet. O app não envia dados: o diário fica em um banco cifrado no aparelho. O PDF está na aba Reunião. O público são os adultos da família, e não crianças.

## Classificação

| Pergunta | Resposta proposta | Por quê |
|---|---|---|
| Categoria | Educação. Produtividade como secundária, na App Store | [PRD, seção 7](../prd-pitoku.md#7-privacidade-e-conformidade-regulatória) |
| Categoria Kids, da Apple | Não | Quem usa é o adulto |
| Google: público-alvo | 18 anos ou mais | Marcar menores traz as regras de famílias. O uso por jovens é da fase 2 |
| Classificação etária | Responder “nenhum” a violência, sexo, drogas, apostas e contato entre pessoas | O app não tem esse conteúdo. O texto é livre, mas ninguém além da família vê |
| Anúncios e compras | Nenhum | |
| Preço e países | De graça, só no Brasil | A v1 tem só a localidade Brasil |

## Privacidade

| Pergunta | Resposta proposta | Por quê |
|---|---|---|
| App Store: coleta dados? | Não, “Dados não coletados” | Nada é transmitido para nós nem para terceiros |
| Google: coleta ou compartilha dados? | Não | Para o Google, coletar é [transmitir para fora do aparelho](https://support.google.com/googleplay/android-developer/answer/10787469). O PDF e a cópia saem por ação da pessoa |
| Rastreia a pessoa? | Não | Não há ferramenta de anúncio nem de medição |
| Usa o ID de publicidade? | Não | Nenhuma biblioteca pede. Confira no manifesto final |
| Dá para apagar os dados? | Sim, no app, em Ajustes | Não há conta para apagar |

**Não envie antes da captura de rede** ([como fazer](../privacidade/bibliotecas.md#a-captura-de-rede)). A resposta “não coleta” veio da leitura do código.

## Saúde

O Google pede a [declaração de apps de saúde](https://support.google.com/googleplay/android-developer/answer/14738291) a todos. A Apple pergunta se o app é um dispositivo médico regulado. Proposta para as duas: **não é um app de saúde**. O Pitoku guarda fatos da escola e não interpreta nada ([ADR 0003](../adr/0003-registrar-sem-interpretar.md)). O jurídico precisa confirmar, junto com a pergunta da Anvisa.

## Criptografia

O app usa criptografia além da que vem no sistema:

- SQLCipher, com AES-256, no banco;
- OpenSSL, com AES-256-GCM e scrypt, na cópia com senha.

Na App Store, declare que ele usa **algoritmos padrão, em vez dos do sistema ou junto com eles**. A [declaração francesa](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/) só é pedida para quem distribui na França, e a v1 sai só no Brasil.

- [ ] Perguntar ao jurídico se há relatório anual de exportação a enviar ao governo dos Estados Unidos

## O que falta

- [ ] Capturas do app final, com dados fictícios ([#43](https://github.com/alvyntech/pitoku/issues/43)). Não use as do protótipo
- [ ] Google Play: ícone de 512 × 512 e imagem de destaque de 1024 × 500
- [ ] Tirar do build de lançamento as [permissões que o app não usa](../privacidade/bibliotecas.md#o-que-fazer-com-elas)
- [ ] Conferir as regras nas páginas oficiais no dia do envio
