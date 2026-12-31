# A chave do banco não sai do aparelho, e o diário fica fora do backup do sistema

O banco cifrado do [ADR 0002](0002-banco-cifrado-com-sqlcipher.md) depende de uma chave que fica no cofre do aparelho. O arquivo e a chave têm vidas diferentes: o iPhone pode guardar a chave depois que o app é apagado, e um backup pode levar o arquivo sem a chave. Decidimos que nenhum dos dois entra no backup do sistema, que a passagem para outro aparelho é só pela cópia cifrada (RF-08) e que o app nunca apaga nem troca uma chave ou um banco por conta própria. Quando não consegue abrir o diário, ele explica e para.

**A chave**

- São 32 bytes aleatórios, criados no primeiro uso com `expo-crypto` e guardados com `expo-secure-store`. Ela vai para o SQLCipher como bytes, sem derivação de senha.
- No iPhone ela usa `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: não migra para outro aparelho e só é lida com a tela desbloqueada.
- Não pedimos biometria. Mudar uma digital ou o rosto cadastrado invalidaria a chave, e o diário estaria perdido.
- O app relê a chave antes de criar o banco. No Android, a biblioteca não avisa quando a gravação falha.

**O backup**

- **Android:** `allowBackup` fica desligado, e regras de extração excluem tudo da nuvem e da passagem direta entre aparelhos. No Android 12 ou mais novo, só o `allowBackup` [não impede a passagem direta](https://developer.android.com/about/versions/12/behavior-changes-12#backup-restore) em algumas marcas.
- **iPhone:** a pasta do banco é marcada como fora do backup a cada abertura do app, no código nativo que `plugins/banco-fora-do-backup.js` gera.

**O que acontece em cada caso**

| Caso | O que o app encontra | Resultado |
|---|---|---|
| Primeiro uso | Nem chave nem banco | Cria os dois |
| Reinstalar no Android | Nem chave nem banco | Diário vazio, com chave nova |
| Reinstalar no iPhone | Pode haver chave sem banco | Diário vazio, com a mesma chave |
| Restaurar um backup ou trocar de aparelho | Nada, ou só a chave se for o mesmo iPhone | Diário vazio. A família traz a cópia cifrada |
| O banco chegou sem a chave, apesar das regras | Banco sem chave | Explica e não cria outra chave |
| O cofre deu erro | Não dá para saber | Explica e oferece tentar de novo |
| A chave não abre o arquivo | Banco e chave que não combinam, ou arquivo danificado | Explica e oferece tentar de novo |
| O arquivo não pode ser lido ou criado | Erro ao ler ou ao criar, por falta de espaço, por exemplo | Explica e oferece tentar de novo |
| O diário é de uma versão mais nova do app | Uma versão do banco que o app não conhece | Explica, não altera nada e pede a versão mais recente ([ADR 0007](0007-migracoes-em-sql.md)) |
| Build sem SQLCipher | `cipher_version` vazio, ou um banco novo que saiu legível | Recusa antes de gravar e pede a versão mais recente do app |
| Apagar tudo foi interrompido | A marca ao lado do banco | Termina de apagar e começa um diário vazio ([ADR 0009](0009-apagar-tudo-com-marca.md)) |
| Já havia um arquivo legível | O cabeçalho comum do SQLite | Recusa antes de gravar e explica que o arquivo está sem proteção |

**Opções consideradas**

- Deixar o banco no backup e tratar só a falha ao abrir: a família veria o diário voltar sem poder abri-lo, e uma cópia dos dados sairia do aparelho, contra o [ADR 0001](0001-dados-so-no-aparelho.md).
- Levar também a chave, pelas Chaves do iCloud: resolveria a troca de iPhone, mas poria a chave na nuvem e não serviria para o Android.
- Criar uma chave nova quando ela falta: o app voltaria a abrir, mas trocar o arquivo por um vazio apagaria o diário sem a família pedir.

**Consequências**

- Quem reinstala o app ou troca de aparelho sem a cópia cifrada perde o diário. O app diz isso em Ajustes e na tela de guardar a cópia.
- As boas-vindas e os Ajustes trazem uma cópia ([ADR 0008](0008-formato-da-copia-cifrada.md)). A tela de falha ainda não tem um caminho para recomeçar ou trazer uma cópia, porque isso pede apagar o arquivo que não abre. Por enquanto, ela lembra que a cópia abre em outro aparelho e diz que ali ainda não dá para trazê-la. O [ADR 0009](0009-apagar-tudo-com-marca.md) já define como apagar. Falta decidir como oferecer isso sem risco de perder um diário que ainda abriria, e deve sempre partir de um toque da família.
- No Android, o próprio `expo-secure-store` remove uma entrada que não consegue mais decifrar. Ela já não servia, e o app trata o caso como banco sem chave.
- O `expo-sqlite` é sempre compilado do código. O binário pronto do pacote usa o SQLite comum, sem cifra.
- Preferências guardadas fora do banco também não entram no backup do Android.
- Mudar o nome da chave no cofre, o nome do arquivo ou a pasta do banco deixa sem abrir os diários que já existem.
