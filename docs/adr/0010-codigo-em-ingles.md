# O código é em inglês, e a família lê em português

Pastas, arquivos, rotas, funções e tabelas nasceram em português, no meio de bibliotecas que só falam inglês. Decidimos passar o código para o inglês (en-US), para abrir o projeto a mais pessoas e seguir o padrão dessas bibliotecas. O que a família lê continua em português do Brasil, e a documentação também. Fazemos a troca agora porque nenhuma família tem o app: os nomes guardados ainda podem mudar sem migração.

| Em inglês | Em português do Brasil |
|---|---|
| Nomes no código, pastas, arquivos e rotas do app | Textos da tela, do PDF e do leitor de tela |
| Nomes guardados: tabelas, colunas, valores, a chave no cofre e os campos da cópia | Documentos de `docs/` e READMEs |
| Comentários no código | Nomes de arquivo que a família vê, como `resumo-da-reuniao-AAAA-MM-DD.pdf` |
| Mensagens de erro para quem desenvolve | |
| Commits e pull requests | |

Os nomes das pastas de `docs/` e dos arquivos de `site/` ficam como estão. Vários são endereços públicos ou links já usados, e mudá-los não ajudaria quem lê o código.

O [glossário](../GLOSSARY.md#nomes-no-código) liga cada termo em português ao nome no código.

**Opções consideradas**

- Deixar tudo em português: não custa nada agora e mantém no código as palavras da família. Mas limita quem pode contribuir, e cada arquivo continua misturando dois idiomas.
- Trocar só os nomes e deixar comentários, erros e commits em português: seria menos trabalho, mas quem não lê português entenderia o nome e não o motivo.
- Passar também a documentação para o inglês: ela trata de escola, leis e famílias do Brasil, e quem cuida do produto a lê em português.
- Manter em português só os nomes guardados: cada consulta teria que traduzir de um idioma para o outro, e depois do primeiro convite a troca pediria migração.

**Consequências**

- As tabelas, as colunas e os valores mudam nas próprias migrações iniciais, sem uma migração nova. É uma exceção à regra do [ADR 0007](0007-migracoes-em-sql.md), possível só porque nada foi publicado para famílias.
- Uma instalação antiga de desenvolvimento precisa recomeçar. A chave do banco muda de nome, e o app mostra que o diário não abre. Use **Começar de novo**.
- As cópias de teste feitas antes da troca não abrem mais. O formato do arquivo continua 1 ([ADR 0008](0008-formato-da-copia-cifrada.md)), mas os nomes dentro dele são outros. As cópias fictícias do repositório são convertidas.
- Depois da primeira família convidada, nada disso vale mais. Mudar um nome guardado pede uma migração, e as cópias já feitas precisam continuar abrindo.
- Os textos da tela não mudam com a troca. Cada pull request só renomeia ou traduz comentários e erros, sem mudar o que o app faz.
- O histórico do Git antes desta decisão continua em português.
