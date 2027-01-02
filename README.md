# Pitoku

Diário local para famílias acompanharem o plano escolar individualizado (**PEI/PAEE** no Brasil). A família anota em poucos toques o que aconteceu na escola e o que ajudou, e leva um resumo de uma página para a reunião.

**Situação:** protótipo pronto e app em desenvolvimento, ainda fora das lojas. Ele já cria o diário com apelido e ano escolar, guarda os seis tipos de registro e as metas e os apoios do plano escolar, mostra o diário com filtros, edita registros com histórico, apaga com Desfazer, marca por semana quais apoios aconteceram, mostra a prévia do resumo da reunião, com o período, as seções e os itens que a família escolher, compartilha esse resumo em PDF ou como texto, abre a Ajuda, guarda e restaura uma cópia com senha, apaga tudo, deixa mudar o perfil e a aparência em Ajustes e conta, em Sobre o Pitoku, onde os dados ficam e o que ele não faz. A v1 é a fase 1 do [PRD](docs/prd-pitoku.md), para iOS e Android, em português do Brasil.

[Site](https://pitoku.alvyntech.com) · [Protótipo](docs/prototype/README.md) · [Página na Alvyn Tech](https://alvyntech.com/pitoku/) · [Issues da v1](https://github.com/alvyntech/pitoku/issues)

![Hoje, Novo registro, Plano escolar e Reunião no protótipo](docs/design/media/telas-do-prototipo.png)

## O que a v1 faz

- Começa com um apelido e o ano escolar, sem conta
- Registra seis tipos de acontecimento, com só a data obrigatória
- Guarda metas e apoios do plano, e transforma meta sem critério em pergunta para a reunião
- Corrige um registro sem perder a versão anterior, e apaga com Desfazer
- Marca, por semana, quais apoios aconteceram
- Mostra a linha do tempo, com filtro para o que está aguardando resposta
- Gera o resumo da reunião em PDF de uma página, que sempre abre pelo que funcionou
- Guarda tudo em um banco cifrado no aparelho, com cópia protegida por senha
- Apaga tudo do aparelho quando a família quiser, em dois passos
- Segue o modo claro ou escuro e a redução de movimento do aparelho, ou o que a pessoa fixar. Sem som e sem notificações

Vários perfis, anexos, Voz do jovem, sincronização e modelos de e-mail ficam para a fase 2.

## O que ele não faz

Não interpreta registros, não dá nota à escola, não diz se algo é ilegal e não faz diagnóstico. É uma ferramenta de organização da família e não substitui a escola, a equipe clínica nem orientação jurídica. O motivo está no [ADR 0003](docs/adr/0003-registrar-sem-interpretar.md).

## Experimentar o protótipo

Abra [`docs/prototype/onboarding.html`](docs/prototype/onboarding.html) no navegador. Não há nada para instalar. Use dados fictícios: tudo some ao recarregar a página.

## Rodar o app

O app usa módulos nativos e **não roda no Expo Go**. Na primeira vez, você compila um build de desenvolvimento no seu computador, sem precisar de conta na Expo.

**Antes de começar**

- [Node.js](https://nodejs.org) 24
- Para Android: JDK 17, Android Studio e um emulador, conforme o [guia do Expo](https://docs.expo.dev/workflow/android-studio-emulator/)
- Para iOS: um Mac com Xcode 26.4 ou mais novo, CocoaPods e um simulador, conforme o [guia do Expo](https://docs.expo.dev/workflow/ios-simulator/)

**Primeira vez**

```bash
git clone https://github.com/alvyntech/pitoku.git
cd pitoku
npm install
npm run android   # ou: npm run ios
```

O comando gera a pasta `android/` ou `ios/`, compila, instala o app e abre o servidor. Essas pastas ficam fora do Git: mude o `app.json`, não elas.

**Depois disso**, `npm start` basta. Compile de novo só quando entrar uma biblioteca nativa ou mudar o `app.json`, com `npx expo prebuild --clean` antes.

| Comando | O que faz |
|---|---|
| `npm run check` | Tudo o que vem abaixo, antes de abrir um pull request |
| `npm run typecheck` | Confere os tipos |
| `npm run lint` | Roda o ESLint |
| `npm run format:check` | Confere a formatação. `npm run format` corrige |
| `npm test` | Roda os testes, sem simulador. Um deles gera os projetos nativos em uma pasta temporária e confere a cifra e o backup |

`npm run icons` refaz os ícones, a imagem de abertura e os desenhos dos registros, a partir da [marca](docs/design/branding/README.md) e de `site/desenhos/`.

`npm run licenses` refaz a lista da tela Licenças, a partir do que vai no app. Rode depois de instalar, tirar ou atualizar uma biblioteca.

`npm run pdf-glyphs` separa da Inter as letras que o PDF da reunião leva dentro. Rode depois de atualizar `@expo-google-fonts/inter`. Um teste avisa.

Cada pull request roda o `npm run check`, gera o bundle de iOS e Android, confere se a lista de licenças está em dia e, quando `site/` muda, confere o site. Está em [`check.yml`](.github/workflows/check.yml). Por enquanto ele está desativado, por um problema de cobrança na conta do GitHub ([#9](https://github.com/alvyntech/pitoku/issues/9)): rode os comandos no seu computador antes de abrir o pull request.

Para instalar uma biblioteca nativa, use `npx expo install <pacote>`. Depois, rode `npm run licenses` e inclua o arquivo que mudar.

### Pastas

| Pasta | O que tem |
|---|---|
| `app/` | As rotas. Cada arquivo só exporta uma tela |
| [`src/features/`](src/features/README.md) | Telas, componentes e hooks, uma pasta por funcionalidade |
| [`src/design-system/`](src/design-system/README.md) | Cores, textos e componentes de todas as telas, com uma tela interna para vê-los |
| [`src/domain/`](src/domain/README.md) | Regras puras. Não importa React, Expo nem o banco, e o lint barra |
| [`src/data/`](src/data/README.md) | O banco, os repositórios, a cópia cifrada, o apagar tudo e a aparência escolhida |
| `plugins/` | Ajustes nos projetos nativos, aplicados pelo `expo prebuild` |
| [`src/locales/`](src/locales/README.md) | Os textos da interface, por idioma |
| [`src/regions/`](src/regions/README.md) | Os termos, as siglas e as fontes de cada lugar. A v1 tem só o Brasil |
| `assets/brand/` | Ícones, imagem de abertura e passarinho, gerados por `npm run icons` |
| `assets/entries/` | O desenho de cada tipo de registro, também gerado por `npm run icons` |
| `tests/` | Testes do projeto como um todo. Os das regras ficam ao lado delas |

### Builds no EAS

O `eas.json` tem os perfis `development` (aparelho e emulador Android), `development-simulator` (simulador iOS), `preview` (teste interno) e `production` (lojas). O número do build fica no EAS. Os dois últimos fixam a imagem com o Xcode e tiram do iPhone as [chaves de desenvolvimento](docs/privacidade/bibliotecas.md#o-que-é-só-de-desenvolvimento). Eles ainda não rodam: falta [ligar o projeto a uma conta Expo](docs/drafts/01-plano-tecnico-v1.md#em-aberto).

## Documentação

| Documento | O que tem |
|---|---|
| [PRD](docs/prd-pitoku.md) | Problema, requisitos por fase, privacidade, negócio e validação |
| [Glossário](docs/GLOSSARY.md) | Os termos do produto, os que evitamos e os nomes deles no código |
| [Decisões](docs/adr) | Dados só no aparelho, banco cifrado, registrar sem interpretar, Expo SDK 58, chave e backup, estilos sem biblioteca, migrações em SQL, formato da cópia, apagar tudo, código em inglês, escolha de claro ou escuro |
| [Plano técnico da v1](docs/drafts/01-plano-tecnico-v1.md) | Stack, testes e o que está em aberto |
| [Caminho até o beta](docs/drafts/02-caminho-ate-o-beta.md) | Nome, contas das lojas, entrevistas, revisões e beta fechado |
| [Privacidade](docs/privacidade/README.md) | A avaliação de impacto, o que cada biblioteca faz com a rede e a política para as famílias |
| [Diagramas](docs/diagrams) | [Uso](docs/diagrams/use-cases.md), [aplicativo](docs/diagrams/application.md), [resumo da reunião](docs/diagrams/meeting-summary.md) e [banco](docs/diagrams/database.md) |
| [Marca](docs/design/branding/README.md) e [convenções](docs/design/conventions/interface.md) | Símbolo, cores, regras de interface e tom |
| [Site](site/README.md) | A landing e como publicá-la |

## Privacidade neste repositório

Não coloque nome, foto, relato ou documento de nenhuma criança em issues, capturas ou testes. Use dados fictícios, como os do protótipo.

---

Feito pela [Alvyn Tech](https://alvyntech.com).
