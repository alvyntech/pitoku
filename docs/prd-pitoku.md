# PRD: Pitoku, diário do plano escolar

> Cópia do PRD “Diário do IEP / PEI”, com o nome do produto atualizado para **Pitoku** em 25/12/2026. Esta versão pública omite parte do planejamento comercial; o restante segue o original. Os caminhos da “Base de Conhecimento” apontam para o acervo de pesquisa da Alvyn Tech, que fica fora deste repositório.

- **Produto:** Pitoku (antes, Diário do IEP / PEI)
- **Vertical:** Neurodiversidade — Alvyn Tech
- **Posição no Roadmap:** Fase 2 — Curto Prazo (**Preparar no T4/2027; expandir para o Canadá depois**)
- **Estratégia de Lançamento (Refinamento do Roadmap):** Começar pelo **PEI em português (Brasil)** sobre o núcleo local em Expo/React Native já consolidado no *Tralalá*, permitindo uso real em casa e validação com famílias brasileiras antes de incorrer nos custos de revisão jurídica canadense e tradução nativa para francês canadense (`fr-CA`).
- **Base de Conhecimento:** `ideias/CA/diario-do-iep` (00 a 06), `_refinamentos/01-roadmap-do-que-criar-agora.md`, `_pesquisa/01`, `03`, `09`, `12`, `13`, `14`.
- **Aviso:** Ferramenta de organização e registro factual da família. Não diagnostica, não avalia, não emite parecer jurídico ou pedagógico e não substitui escola, equipe clínica ou advogados.

---

## 1. Visão Geral e Posicionamento

O **Pitoku** é um aplicativo *local-first* (móvel e web instalável) feito para que **famílias acompanhem, na prática, se o plano educacional individualizado (PEI/PAEE no Brasil; IEP/IIP/*plan d'intervention* no Canadá) está saindo do papel**.

Em vez de posicionar a família contra a escola ou tentar interpretar leis automaticamente com IA, o produto adota um **tom de parceria factual**:
- Traduz metas e acomodações para linguagem simples, destacando metas sem critério mensurável.
- Permite registrar eventos do dia em **20 segundos** (incluindo *"o que funcionou"*, dias encurtados, pedidos de *"fique em casa"*, incidentes e conversas sem resposta).
- Gera um **Resumo de 1 Página em PDF** para reuniões escolares que **sempre abre pelo que funcionou**, seguido de fatos do período e perguntas abertas.

---

## 2. O Problema e a Oportunidade

### 2.1 Evidências do Problema
* **No Brasil (mercado de entrada tático no T4/2027):** O Decreto 12.686/2025 e a Portaria MEC 421/2026 tornaram obrigatórios o PEI/PAEE anuais e exigiram *"registro das devolutivas às famílias"* dentro do PEI. Cerca de 918.877 matrículas de estudantes com TEA foram registradas em 2024. Ferramentas existentes (como a Vínculoo) atendem o lado da escola/professor, mas a família continua sem um histórico portátil próprio (usando WhatsApp solto, fotos de bilhetes e memória).
* **No Canadá / Ontário (mercado seguinte):** Em 2023/24, 334.860 alunos (16% da rede pública) tinham IEP. O relatório do Auditor Geral de Ontário (2026) revelou que:
  * Pelo menos **90%** das metas anuais auditadas não tinham critério mensurável.
  * **39%** dos professores relataram exclusão informal não documentada em 2024/25, enquanto os registros oficiais mostraram média de apenas 239 alunos/ano.
  * A **Recomendação 11** do Auditor pediu um canal para pais informarem exclusões sem represália, e o Ministério concordou.
  * **63%** dos diretores do fundamental já recomendaram que um aluno ficasse em casa (People for Education, 2023–24).

### 2.2 Lacuna de Mercado
* Sistemas escolares canadenses (`clevr`, `IEP Online`, `IEP Evolve`) pertencem à escola.
* Apps de família dos EUA (`IEP Compass`, `Undivided`) são focados em legislação americana (IDEA / Seção 504), empurram para confronto jurídico com IA e cobram caro (USD 79,99 a 149/ano).
* O *National Exclusion Tracker* (NET) no Canadá coleta relatos anônimos para *advocacy*, mas não devolve à família uma linha do tempo própria nem um resumo para a reunião escolar.

---

## 3. Objetivos e Não-Objetivos

### 3.1 Objetivos do Produto
1. Reduzir o tempo de registro de um evento escolar para **menos de 20 segundos** (e o primeiro registro após abrir o app para **< 1 minuto**).
2. Dar às famílias uma **memória documental portátil** entre anos letivos, escolas e países.
3. Melhorar a qualidade das reuniões escolares com um **resumo de 1 página** objetivo, colaborativo e imprimível.
4. Incluir o adolescente (13–14+ anos) como **coautor** do próprio plano de transição através do espaço *"Voz do Jovem"*, com privacidade controlada por ele.

### 3.2 Não-Objetivos (Fora do Escopo do MVP)
* ❌ **Leitura automática de PDF do IEP por IA** (cada escola/conselho usa um modelo diferente; erro de OCR em documento sensível destrói a confiança).
* ❌ **IA generativa para dar parecer jurídico ou "apontar ilegalidades"** (risco de exercício ilegal da advocacia e conflito escolar).
* ❌ **Gravação de áudio de reuniões** (risco jurídico não verificado).
* ❌ **Algoritmos de "índice de descumprimento", pontuação da escola ou detecção clínica de padrões** (mantém o produto fora do regime de dispositivo médico na Anvisa e na Health Canada).
* ❌ **Portal para escolas**.

---

## 4. Personas e Papéis

| Papel | Perfil | Necessidade Principal |
| :--- | :--- | :--- |
| **Cuidador Principal (Brasil / Canadá)** | Mãe ou pai (muitas vezes também neurodivergente) de criança/adolescente com PEI/IEP. | Registrar rápido no celular quando a escola liga ou manda bilhete; chegar à reunião com fatos organizados sem precisar revirar e-mails e WhatsApp. |
| **Jovem Coautor (13+ anos)** | Adolescente em transição escolar (ex.: 8º ano / Grade 8). | Registrar o que funciona para ele na sala de aula sem sentir que o app é um sistema de vigilância dos pais. |
| **Professor / Equipe Escolar (Indireto)** | Professor regente ou de AEE / Educação Especial. | Receber na reunião um documento claro de 1 página que valorize o que deu certo e apresente dúvidas objetivas, sem tom acusatório. |

---

## 5. Requisitos Funcionais por Fase

### Fase 1 — Diário Local (Lançamento inicial em pt-BR no T4/2027; base pronta para en-CA/fr-CA)
*Reaproveita a arquitetura local do Tralalá. Sem conta, sem servidor, 100% funcional offline.*

| ID | Funcionalidade | Descrição e Regras de Negócio | Critério de Aceite |
| :--- | :--- | :--- | :--- |
| **RF-01** | **Onboarding sem conta** | Entrada direta por apelido da criança e ano escolar (sem nome completo, data de nascimento ou diagnóstico). | Do primeiro toque ao primeiro registro em **< 60 segundos**. |
| **RF-02** | **Pacote de Localidade** | Seletor de contexto (`BR - PEI/PAEE`, `ON - IEP`, `BC - IEP`, `SK - IIP`, `QC - Plan d'intervention`) que adapta todo o vocabulário e textos de ajuda sem reiniciar. | Troca instantânea de terminologia em toda a interface. |
| **RF-03** | **Plano (Metas e Acomodações)** | Cadastro manual de 2 a 3 metas principais e lista de acomodações combinadas. Se uma meta ficar sem critério mensurável, o app marca como *"em aberto"* e gera a pergunta sugerida para a reunião (*"Como vamos saber que esta meta foi alcançada?"*). | Adicionar, editar e arquivar metas/acomodações; geração automática da pergunta em metas sem critério. |
| **RF-04** | **Registro em 3 Passos (20s)** | 6 tipos de registro: (1) Dia completo (1 toque), (2) Dia encurtado (horas fora), (3) Pedido de "fique em casa", (4) Incidente, (5) Conversa/E-mail/WhatsApp (com flag *"aguardando resposta"*), (6) **Algo que funcionou**. Campos pedem papéis (*"direção"*, *"colega A"*), nunca nomes próprios de terceiros. | Apenas a data é obrigatória; lembrete visual para não citar nomes de outras crianças. |
| **RF-05** | **Avaliação Semanal de Acomodações** | Checklist semanal simples para cada acomodação cadastrada: `Sim` / `Em parte` / `Não` / `Não sei`. | Resposta com 1 toque por item; histórico por semana. |
| **RF-06** | **Linha do Tempo** | Lista cronológica reversa (mais recente primeiro), filtrável por tipo e por pendências (*"aguardando resposta"*). Permite marcar conversa como respondida e apagar com *"desfazer"*. | Filtros funcionais e edição com preservação de histórico. |
| **RF-07** | **Gerador de Resumo de Reunião (PDF/Texto)** | Seleciona período e seções. **Regra obrigatória:** o documento abre com *"O que funcionou"*, seguido pelos fatos do período (dias encurtados, pendências) e perguntas sobre metas em aberto. | Prévia fiel e exportação em PDF de **1 página** legível em impressão P&B (`expo-print` + `expo-sharing`). |
| **RF-08** | **Portabilidade e Exclusão** | Exportar cópia completa cifrada e botão de *"Apagar tudo"* em dois passos. | Exportação e limpeza integral funcionando offline. |
| **RF-09** | **Ajuda com Fontes** | Glossário de siglas e canais oficiais locais, com URL e data da última verificação. | Textos informativos claros com aviso de não ser parecer jurídico. |

### Fase 2 — Família Inteira e Voz do Jovem (Pós-validação no Brasil / Preparação Canadá)
* **RF-10 — Múltiplos Perfis:** Suporte a mais de um filho na mesma instalação (ex.: caçula na creche/Kindergarten e mais velho no fundamental/médio).
* **RF-11 — Anexos Locais Cifrados:** Foto de bilhete escolar ou PDF do PEI anexado a um registro ou ao plano.
* **RF-12 — Espaço "Voz do Jovem" (13+ anos):** Área protegida por código próprio do adolescente. Padrão *"Só eu"*. O jovem decide nota a nota o que deseja compartilhar com os pais. Notas privadas aparecem na linha do tempo geral apenas como *"nota privada"* (sem conteúdo nem permissão de exclusão pelos pais).
* **RF-13 — Sincronização Cifrada Opcional (E2EE):** Entre cuidadores responsáveis, em servidor canadense (para o Canadá) ou brasileiro (para o Brasil), com frase de recuperação.
* **RF-14 — Modelos de E-mail Educado:** Templates neutros e factuais para confirmar combinados por escrito após ligações da escola.

### Fase 3 — Expansão Provincial e Advocacy
* **RF-16 — Envio Opcional de Estatísticas Agregadas:** Com consentimento explícito, envio anônimo de contagens de exclusão para parceiros de *advocacy* (ex.: *National Exclusion Tracker*).

---

## 6. Requisitos Não-Funcionais e Arquitetura Técnica

### 6.1 Stack Recomendada (Alinhada ao Núcleo Tralalá)
* **Framework:** Expo + React Native + TypeScript (iOS, Android e versão web de demonstração).
* **Banco de Dados Local:** `expo-sqlite` com **SQLCipher** habilitado (`useSQLCipher`, chave armazenada no Keychain/Keystore nativo e verificação automatizada via `PRAGMA cipher_version` no *prebuild*).
* **Geração de PDF:** HTML estático renderizado via `expo-print` (`printToFileAsync`) e compartilhado via `expo-sharing`.
* **Localização:** Arquivos i18n separados do código (`pt-BR`, `en-CA`, `fr-CA`, depois `de-DE`) + pacotes de conteúdo por jurisdição.
* **Telemetria:** Zero SDKs de analytics de terceiros ou publicidade.

### 6.2 Design Neuroinclusivo
* Alvos de toque ≥ **48 px / 44 pt**.
* Som desligado por padrão; respeito nativo a `prefers-reduced-motion`.
* Sem sequências de dias (*streaks*), sem notificações de cobrança por padrão (aceitar uso sazonal antes de reuniões).
* Contraste mínimo WCAG 2.2 AA e modo escuro automático.

---

## 7. Privacidade e Conformidade Regulatória

| Jurisdição / Norma | Exigência Crítica | Como o Produto Atende |
| :--- | :--- | :--- |
| **Brasil (LGPD Art. 14 + ECA Digital)** | Melhor interesse, sem perfilamento, sem engajamento compulsivo. | Dados locais sem conta na Fase 1; sem diagnóstico ou nome real; zero notificações por padrão. |
| **Canadá (PIPEDA + OPC Children's Privacy Code 2026)** | Consentimento próprio de jovens de 13–15 anos; avisos em inglês e francês; avaliação de impacto. | Espaço *"Voz do Jovem"* com privacidade padrão *"Só eu"* e aviso visual claro; publicação bilíngue (`en-CA`/`fr-CA`) antes do lançamento lá. |
| **Québec (Lei 25)** | Consentimento parental até 14 anos; restrição de transferência para fora da província. | Lançar no Québec apenas após revisão jurídica local, tradução nativa e servidor em região canadense (Fase 2/3). |
| **Saúde (Anvisa / Health Canada)** | Não se enquadrar como Software como Dispositivo Médico (SaMD). | Registro estritamente factual; nenhuma inferência, diagnóstico, escore clínico ou alerta de conduta. |
| **Lojas de Aplicativos** | Políticas rigorosas na categoria *Kids*. | Publicar na categoria **Educação** ou **Produtividade** (público declarado: pais/adultos, com espaço opcional para 13+). |

---

## 8. Modelo de Negócio e Rentabilização

O produto reconhece que **vendas diretas B2C para famílias não pagam o desenvolvimento nos dois primeiros anos**.

| Plano / Canal | Preço Sugerido | O que Inclui |
| :--- | :--- | :--- |
| **Gratuito (Para sempre)** | R$ 0 / CAD 0 | 1 perfil, plano completo, registros ilimitados, linha do tempo, resumo em PDF, exportar/apagar tudo. **Tudo o que a família precisa para a reunião.** |
| **Completo (Compra Única)** | ~R$ 49–69 (BR) / CAD 34,99 (CA) | Múltiplos filhos, anexos cifrados (fotos/PDFs), modelos de e-mail, resumo bilíngue lado a lado. |
| **Sincronização (Assinatura Anual)** | ~CAD 19,99/ano (opcional) | Cópia cifrada E2EE na nuvem para múltiplos cuidadores e jovem (cobre custo de servidor). |

---

## 9. Validação, Métricas e Critérios de Parada

### 9.1 Pré-construção (T4/2027)
* **8 a 10 entrevistas** (30 min) com famílias sobre o PEI no Brasil e o IEP em Ontário (como preparam reuniões, onde guardam bilhetes).
* **3 a 5 conversas com professores** mostrando o Resumo de 1 Página para validar se o formato ajuda ou atrapalha.
* **2 revisões pagas** com adultos autistas/TDAH sobre tom e linguagem.

### 9.2 Métricas do Beta Fechado (30–50 famílias por 8–12 semanas)
* Tempo até o 1º registro: **mediana < 1 min**.
* Retenção na 4ª semana: **≥ 50%** das famílias com ao menos 1 registro.
* Adoção real: **≥ 10 resumos** levados a reuniões escolares reais, com **≥ 70%** das famílias relatando que ajudou a conversa.
* Tom colaborativo: **> 15%** dos registros totais marcados como *"funcionou"*.
* Incidentes de privacidade: **zero**.

### 9.3 Critérios de Parada (Pivotar ou Estacionar)
1. Menos de 30% das famílias registram na 4ª semana **e** nenhuma leva o resumo a uma reunião.
2. Professores avaliam que o resumo gera atrito mesmo após duas rodadas de ajuste.
3. Revisão jurídica aponta bloqueio não contornável pela arquitetura local.
