# Apagar tudo começa por uma marca, e a chave sai antes do banco

Apagar tudo (RF-08) mexe em lugares que não têm uma transação em comum: o cofre, a pasta do banco e os arquivos temporários. O sistema pode encerrar o app entre um e outro. Sem a chave e com o banco ainda no disco, a próxima abertura diria que o diário está sem a chave e que nada foi apagado ([ADR 0005](0005-chave-e-backup-do-banco.md)). Decidimos guardar primeiro uma marca de que a família confirmou, e só tirar a marca quando não sobrar nada. Toda abertura do app olha a marca antes de abrir o diário e termina o que faltar.

**A ordem**

| Passo | Se o app fechar logo depois |
|---|---|
| 1. Criar `pitoku.apagando` ao lado do banco | A próxima abertura apaga tudo, sem perguntar de novo |
| 2. Esperar a escrita em andamento e fechar o banco | O mesmo |
| 3. Apagar a chave e conferir que ela saiu do cofre | O arquivo que resta não abre mais. A próxima abertura apaga o resto |
| 4. Apagar o banco e o que mais estiver na pasta dele | A próxima abertura limpa os temporários |
| 5. Esvaziar as pastas de arquivos temporários | A próxima abertura tira a marca |
| 6. Tirar a marca | Primeiro uso: chave nova e diário vazio |

- Se a marca não puder ser criada, nada é apagado, e a tela diz isso.
- Se um passo falhar, os outros rodam assim mesmo. O app mostra que falta terminar, oferece tentar de novo e não abre um diário novo enquanto a marca existir.
- Cada passo pode rodar de novo quando já não há o que apagar.
- Nada disso usa a rede.

**O que conta como tudo**

- A pasta do banco inteira, menos a marca: o banco, o `-journal`, o `-wal` e o `-shm`.
- O cache do app, onde ficam a cópia compartilhada e, quando existir, o PDF da reunião. No iPhone, também a pasta `tmp`, para onde o sistema copia o arquivo escolhido em **Trazer uma cópia**.
- O sistema também escreve nessas pastas temporárias e pode não deixar apagar o que é dele. Isso só conta como falha se sobrar um `.pitoku` ou um `.pdf`.
- O perfil fica no banco e sai com ele. Ainda não há preferência guardada fora do banco. As de aparência e movimento ([#29](https://github.com/alvyntech/pitoku/issues/29)) precisam entrar aqui.

**Opções consideradas**

- Apagar o banco antes da chave, sem marca: uma interrupção deixaria a chave e os temporários para trás, sem ninguém saber. E, se o arquivo não saísse, continuaria legível.
- Só esvaziar as tabelas: o arquivo e a chave continuariam no aparelho.
- Guardar a marca no cofre: no iPhone, o cofre pode sobreviver à desinstalação, e a marca apagaria um diário novo depois de reinstalar.
- No Android, `ActivityManager.clearApplicationUserData()`: apaga tudo de uma vez, mas fecha o app, não existe no iPhone e pediria código nativo próprio.

**Consequências**

- As boas-vindas já abrem sobre um banco novo, vazio e com outra chave, como no primeiro uso. Do diário anterior não fica nada.
- Depois da segunda confirmação não há como voltar, nem fechando o app.
- O que a família já salvou ou enviou para fora do app não é alcançado. A tela avisa.
- Um dado novo guardado fora da pasta do banco e das pastas temporárias precisa de um passo em [`banco.ts`](../../src/data/banco/banco.ts). Um arquivo temporário com outra extensão entra em `TEM_DADOS`, em [`arquivos.ts`](../../src/data/apagar/arquivos.ts). Um segundo banco na mesma pasta precisa ser fechado antes.
- Ficam no aparelho itens das bibliotecas, sem dado da família: a cor de fundo que o `expo-system-ui` guarda no Android e a chave com que o `expo-secure-store` cifra o próprio cofre.
- Apagar um arquivo não sobrescreve o disco. O que sobrar nele está cifrado com uma chave que já não existe.
