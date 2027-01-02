# Pitoku

Vocabulário do diário que a família usa para acompanhar o plano escolar. Os termos que mudam de país ou província ficam em **Localidade**, em [Dados](#dados). Os nomes em inglês usados no código estão em [Nomes no código](#nomes-no-código).

## Pessoas

**Família**:
Quem cuida da criança ou do adolescente e usa o app. É dona dos registros.
_Evite_: usuário, cliente, responsável legal

**Estudante**:
A criança ou o adolescente que tem o plano escolar. No app aparece só pelo **apelido**, com o ano escolar.
_Evite_: aluno especial, paciente, portador

**Jovem**:
Estudante com 13 anos ou mais que escreve as próprias notas em **Voz do jovem**. Entra na fase 2.
_Evite_: menor, dependente

**Escola**:
A equipe que atende o estudante. É tratada como parceira. Nos registros, cada pessoa aparece pelo **papel** (“direção”, “colega A”), nunca pelo nome.
_Evite_: a outra parte, instituição infratora

## Plano escolar

**Plano escolar**:
O documento individual que a escola escreve com metas e apoios. O nome oficial vem da localidade: PEI e PAEE no Brasil.
_Evite_: laudo, prontuário

**Meta**:
O que o estudante está aprendendo a fazer, segundo o plano. A família copia as duas ou três principais.
_Evite_: objetivo terapêutico, tarefa

**Critério**:
Como dá para perceber que a meta foi alcançada (“em 3 de 5 oportunidades”).

**Meta em aberto**:
Meta sem critério. Gera a pergunta “Como vamos saber que esta meta foi alcançada?” para a reunião.
_Evite_: meta inválida, meta irregular, descumprimento

**Apoio**:
Ajuste combinado com a escola, como tempo extra. O PRD também diz “acomodação”; na interface em português, use “apoio”.
_Evite_: benefício, privilégio

**Revisão semanal**:
A resposta da família sobre cada apoio em uma semana: Sim, Em parte, Não ou Não sei. Não vira nota nem índice.
_Evite_: avaliação da escola, pontuação

## Diário

**Diário**:
O conjunto de registros de um estudante, em ordem de data. Também é o nome da tela da linha do tempo.

**Registro**:
Um fato anotado pela família em uma data. Tem um de seis tipos.
_Evite_: ocorrência, denúncia, prova

| Tipo | Quando usar |
|---|---|
| **Dia completo** | Ficou na escola durante todo o período |
| **Dia encurtado** | Entrou mais tarde ou saiu antes, com as horas fora |
| **Ficar em casa** | A escola pediu que ficasse em casa |
| **Incidente** | Um fato que a família quer lembrar |
| **Conversa** | Uma troca com a equipe, por qualquer meio |
| **Funcionou** | Um apoio ou uma situação que ajudou |

**Aguardando resposta**:
Conversa em que a família espera um retorno da escola.
_Evite_: atrasada, ignorada

**Versão anterior**:
Como um registro estava antes de uma edição, com a data e a hora da mudança. Sai do banco junto com o registro.
_Evite_: revisão, que já é a dos apoios

**Resumo da reunião**:
Uma página A4, em PDF ou texto, com os fatos de um período. Sempre abre por **O que funcionou**.
_Evite_: relatório, dossiê, laudo

## Dados

**Cópia cifrada**:
Arquivo `.pitoku` com o diário inteiro, protegido por uma senha que a família cria. Serve para trocar de aparelho.
_Evite_: backup na nuvem, sincronização

**Localidade**:
Pacote de vocabulário, anos escolares, textos de ajuda e fontes de um lugar: Brasil, Ontário, Colúmbia Britânica, Saskatchewan ou Québec. Não é o idioma da interface. A v1 traz só o Brasil.
_Evite_: idioma, região

## Nomes no código

O código é em inglês, e a família lê em português. O motivo está no [ADR 0010](adr/0010-codigo-em-ingles.md). Antes de dar nome a algo do produto, procure o termo aqui. Se faltar, acrescente. A troca entra no código em partes, pela [#82](https://github.com/alvyntech/pitoku/issues/82).

| Português | No código | Nota |
|---|---|---|
| Perfil | `profile` | Os dados do estudante no app |
| Apelido | `nickname` | |
| Ano escolar | `grade` | Posição na lista de anos da localidade |
| Plano escolar | `plan` | |
| Meta | `goal` | |
| Critério | `criterion` | |
| Meta em aberto | `openGoal` | |
| Apoio | `support` | |
| Revisão semanal | `weeklyReview` | |
| Resposta | `answer`, `reply` | `answer` é a da família sobre um apoio. `reply` é a da escola em uma conversa |
| Diário | `diary` | |
| Registro | `entry` | Não use `record`, que já é um tipo do TypeScript |
| Papel | `role` | Quem participou |
| Meio | `channel` | Como foi a conversa |
| Horas fora | `hoursOut` | |
| Aguardando resposta | `waiting` | |
| Versão anterior | `EntryVersion` | `review` é só a revisão dos apoios |
| Rascunho | `draft` | |
| Reunião | `meeting` | |
| Resumo da reunião | `summary` | |
| Cópia cifrada | `backup` | `copy` é copiar o texto do resumo |
| Apagar | `erase`, `remove` | `erase` apaga o diário inteiro. `remove` apaga um registro |
| Ajustes | `settings`, `adjustments` | `settings` é a tela. `adjustments` são as mudanças da família no resumo |
| Aparência | `appearance` | |
| Localidade | `region` | Em português, continue evitando “região” |

### Valores guardados

O tipo de um registro e a resposta sobre um apoio ficam no banco e na cópia com estes valores:

| Tipo de registro | Valor |
|---|---|
| Dia completo | `full_day` |
| Dia encurtado | `short_day` |
| Ficar em casa | `stay_home` |
| Incidente | `incident` |
| Conversa | `chat` |
| Funcionou | `worked` |

| Resposta | Valor |
|---|---|
| Sim | `yes` |
| Em parte | `partly` |
| Não | `no` |
| Não sei | `not_sure` |

### Rotas

| Tela | Rota |
|---|---|
| Hoje | `/` |
| Diário | `/diary` |
| Plano escolar | `/plan` |
| Reunião | `/meeting` |
| Novo registro | `/new-entry` |
| Registro | `/entry/[id]` |
| Editar registro | `/entry/[id]/edit` |
| Apoios da semana | `/weekly-review` |
| Ajustes | `/settings` |
| Guardar uma cópia | `/save-backup` |
| Trazer uma cópia | `/restore-backup` |
| Apagar tudo | `/erase-all` |
| Ajuda | `/help` |
| Sobre o Pitoku | `/about` |
| Licenças | `/licenses` |
