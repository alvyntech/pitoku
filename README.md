# Pitoku

Diário local para famílias acompanharem o plano escolar individualizado (**PEI/PAEE** no Brasil). A família anota em poucos toques o que aconteceu na escola e o que ajudou, e leva um resumo de uma página para a reunião.

**Situação:** protótipo pronto, app ainda não começado. A v1 é a fase 1 do [PRD](docs/prd-pitoku.md), para iOS e Android, em português do Brasil.

[Site](https://pitoku.alvyntech.com) · [Protótipo](docs/prototype/README.md) · [Página na Alvyn Tech](https://alvyntech.com/pitoku/) · [Board](https://github.com/orgs/alvyntech/projects/11) · [Issues da v1](https://github.com/alvyntech/pitoku/issues)

![Hoje, Novo registro, Plano escolar e Reunião no protótipo](docs/design/media/telas-do-prototipo.png)

## O que a v1 faz

- Começa com um apelido e o ano escolar, sem conta
- Registra seis tipos de acontecimento, com só a data obrigatória
- Guarda metas e apoios do plano, e transforma meta sem critério em pergunta para a reunião
- Marca, por semana, quais apoios aconteceram
- Mostra a linha do tempo, com filtro para o que está aguardando resposta
- Gera o resumo da reunião em PDF de uma página, que sempre abre pelo que funcionou
- Guarda tudo em um banco cifrado no aparelho, com cópia protegida por senha

Vários perfis, anexos, Voz do jovem, sincronização e modelos de e-mail ficam para a fase 2.

## O que ele não faz

Não interpreta registros, não dá nota à escola, não diz se algo é ilegal e não faz diagnóstico. É uma ferramenta de organização da família e não substitui a escola, a equipe clínica nem orientação jurídica. O motivo está no [ADR 0003](docs/adr/0003-registrar-sem-interpretar.md).

## Experimentar o protótipo

Abra [`docs/prototype/onboarding.html`](docs/prototype/onboarding.html) no navegador. Não há nada para instalar. Use dados fictícios: tudo some ao recarregar a página.

## Documentação

| Documento | O que tem |
|---|---|
| [PRD](docs/prd-pitoku.md) | Problema, requisitos por fase, privacidade, negócio e validação |
| [Glossário](docs/GLOSSARY.md) | Os termos do produto e os que evitamos |
| [Decisões](docs/adr) | Dados só no aparelho, banco cifrado, registrar sem interpretar |
| [Plano técnico da v1](docs/drafts/01-plano-tecnico-v1.md) | Stack, testes e o que está em aberto |
| [Diagramas](docs/diagrams) | [Uso](docs/diagrams/use-cases.md), [aplicativo](docs/diagrams/application.md), [resumo da reunião](docs/diagrams/meeting-summary.md) e [banco](docs/diagrams/database.md) |
| [Marca](docs/design/branding/README.md) e [convenções](docs/design/conventions/interface.md) | Símbolo, cores, regras de interface e tom |
| [Site](site/README.md) | A landing e como publicá-la |

## Privacidade neste repositório

Não coloque nome, foto, relato ou documento de nenhuma criança em issues, capturas ou testes. Use dados fictícios, como os do protótipo.

---

Feito pela [Alvyn Tech](https://alvyntech.com).
