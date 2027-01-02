# Apagar tudo começa por uma marca, e a chave sai antes do banco

Apagar tudo (RF-08) mexe em lugares que não têm uma transação em comum: o cofre, a pasta do banco e os arquivos temporários. O sistema pode encerrar o app entre um e outro. Sem a chave e com o banco ainda no disco, a próxima abertura diria que o diário está sem a chave e que nada foi apagado ([ADR 0005](0005-chave-e-backup-do-banco.md)). Decidimos guardar primeiro uma marca de que a família confirmou, e só tirar a marca quando não sobrar nada. Toda abertura do app olha a marca antes de abrir o diário e termina o que faltar.

**A ordem**

| Passo | Se o app fechar logo depois |
|---|---|
| 1. Criar `pitoku.erasing` ao lado do banco | A próxima abertura apaga tudo, sem perguntar de novo |
| 2. Esperar a escrita em andamento e fechar o banco | O mesmo |
| 3. Apagar a chave e conferir que ela saiu do cofre | O arquivo que resta não abre mais. A próxima abertura apaga o resto |
| 4. Apagar o banco e o que mais estiver na pasta dele | A próxima abertura limpa os temporários |
| 5. Esvaziar as pastas de arquivos temporários | A próxima abertura tira a marca |
| 6. Tirar a marca | Primeiro uso: chave nova e diário vazio |

- Se a marca não puder ser criada, nada é apagado, e a tela diz isso.
- Se um passo falhar, os outros rodam assim mesmo. O app mostra que falta terminar, oferece tentar de novo e não abre um diário novo enquanto a marca existir.
- Cada passo pode rodar de novo quando já não há o que apagar.
- Nada disso usa a rede.

A tela de falha usa a mesma rotina para tirar um diário que não abre ([ADR 0005](0005-chave-e-backup-do-banco.md)). Ela tenta abrir mais uma vez antes do passo 1.

**O que conta como tudo**

- A pasta do banco inteira, menos a marca: o banco, o `-journal`, o `-wal` e o `-shm`.
- O cache do app, onde ficam a cópia compartilhada e, até ser apagado, o PDF da reunião. No iPhone, também a pasta `tmp`, para onde o sistema copia o arquivo escolhido em **Trazer uma cópia**.
- O sistema também escreve nessas pastas temporárias e pode não deixar apagar o que é dele. Isso só conta como falha se sobrar um `.pitoku` ou um `.pdf`. Uma imagem de tela que o sistema não deixe apagar não conta (veja as consequências).
- O perfil fica no banco e sai com ele. As escolhas de aparência e movimento ficam em `pitoku.appearance.json`, na mesma pasta, e saem no passo 4. Depois de cada abertura o app as lê de novo, e a tela volta ao padrão sem reiniciar.

**Opções consideradas**

- Apagar o banco antes da chave, sem marca: uma interrupção deixaria a chave e os temporários para trás, sem ninguém saber. E, se o arquivo não saísse, continuaria legível.
- Só esvaziar as tabelas: o arquivo e a chave continuariam no aparelho.
- Guardar a marca no cofre: no iPhone, o cofre pode sobreviver à desinstalação, e a marca apagaria um diário novo depois de reinstalar.
- No Android, `ActivityManager.clearApplicationUserData()`: apaga tudo de uma vez, mas fecha o app, não existe no iPhone e pediria código nativo próprio.

**Consequências**

- As boas-vindas já abrem sobre um banco novo, vazio e com outra chave, como no primeiro uso. Nele não há nada do diário anterior.
- Depois da segunda confirmação não há como voltar, nem fechando o app.
- O que a família já salvou ou enviou para fora do app não é alcançado. A tela avisa.
- No Android, a permissão para usar o arquivo ou a pasta que a família escolheu, em **Trazer uma cópia** ou em **Salvar em uma pasta**, continua depois de Apagar tudo. O `expo-file-system` pede ao sistema uma permissão que dura e não oferece como devolvê-la. Ela não guarda nada do diário. Pelo código do Android, sai quando a pessoa limpa os dados do app nas configurações. Ao desinstalar, deve sair também. Nada disso foi visto em aparelho. Devolver pediria um módulo nativo próprio, e aceitamos ficar sem ele na v1.
- Se tudo foi apagado e o diário novo não abre, a abertura informa isso, e a tela diz que o apagamento terminou. Isso vale até o app fechar. Depois, sem a marca, o app já não sabe do pedido, e por isso o texto comum diz só que a falha não apagou nada.
- Um dado novo guardado fora da pasta do banco e das pastas temporárias precisa de um passo em [`database.ts`](../../src/data/database/database.ts). Um arquivo temporário com outra extensão entra em `FAMILY_FILE`, em [`files.ts`](../../src/data/erase/files.ts). Um segundo banco na mesma pasta precisa ser fechado antes.
- O sistema pode guardar imagens das telas do app, para mostrar na lista de apps recentes, e elas podem mostrar o diário. O app só alcança as que estiverem nas pastas temporárias, e não avisa se uma delas ficar. **Isso ainda não foi conferido em aparelho.** No iPhone, falta olhar `Library/SplashBoard/Snapshots`, `Library/Caches/Snapshots` e `tmp` depois de apagar. No Android, falta ver se a lista de recentes ainda mostra o diário. Se sobrar imagem, a escolha é entre apagá-la, quando o app puder, e cobrir a tela ao ir para segundo plano.
- Também ficam no aparelho itens das bibliotecas, sem dado da família: a cor de fundo que o `expo-system-ui` guarda no Android e a chave com que o `expo-secure-store` cifra o próprio cofre.
- Apagar um arquivo não sobrescreve o disco. O que sobrar do banco nele está cifrado com uma chave que já não existe.
