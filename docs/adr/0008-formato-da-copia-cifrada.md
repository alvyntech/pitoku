# A cópia usa scrypt e AES-GCM, pelo react-native-quick-crypto

A cópia cifrada (RF-08) sai do aparelho, passa por mensagens e nuvens que não controlamos e precisa abrir daqui a anos, no outro sistema. Quem conseguir o arquivo pode testar senhas sem limite. Decidimos usar `react-native-quick-crypto` para derivar a chave com scrypt e cifrar com AES-256-GCM, em um arquivo com formato próprio e versionado. Não escrevemos nenhuma conta de cifra: o app só junta essas peças.

**A biblioteca**

- Tem manutenção ativa e traz o OpenSSL compilado no app. iPhone e Android rodam o mesmo código, o que diminui o risco de uma cópia não abrir no outro sistema.
- A interface é a do `node:crypto`. Os testes usam o próprio Node, também com OpenSSL, sem simular a cifra.
- A derivação roda fora da linha do JavaScript, e a tela continua respondendo.
- No Android ela liga o OpenSSL dela por dentro, sem expor os símbolos. Assim ele não se mistura com o OpenSSL que o SQLCipher já usa.
- O React Native 0.88 pede o `react-native-nitro-modules` 0.36 ou mais novo. Ficamos na 0.36, a que a biblioteca usa no próprio desenvolvimento.

**O arquivo `.pitoku`, formato 1**

| Posição | Bytes | O que é |
|---|---|---|
| 0 | 6 | `PITOKU` |
| 6 | 1 | Versão do formato: 1 |
| 7 | 1 | Custo do scrypt, em log2 de N: 16 |
| 8 | 1 | r do scrypt: 8 |
| 9 | 1 | p do scrypt: 2 |
| 10 | 16 | Sal, novo a cada cópia |
| 26 | 12 | Vetor inicial do AES-GCM, novo a cada cópia |
| 38 | 4 | Tamanho do conteúdo cifrado, com o byte maior primeiro |
| 42 | … | Conteúdo cifrado |
| fim | 16 | Selo do AES-GCM |

- Os 42 bytes do cabeçalho entram no selo, como dado autenticado. Mudar qualquer um deles impede a abertura.
- O conteúdo é um JSON com a data, a versão do banco e as linhas de todas as tabelas. Uma tabela nova entra sozinha.
- A senha passa por NFKC e vira UTF-8. Sem isso, um “ã” digitado no iPhone poderia não ser o mesmo do Android.
- O nome do arquivo traz só o dia. Sem a senha, dá para ver que é uma cópia do Pitoku, o dia e o tamanho aproximado do diário. O apelido e o que foi escrito, não.

**Restaurar**

1. Sem a senha, o app confere a marca, a versão e o tamanho. Um arquivo cortado é recusado aqui.
2. Com a senha, confere o selo.
3. Monta o diário em um banco na memória, na versão em que ele foi guardado, e aplica as migrações que faltam ([ADR 0007](0007-migracoes-em-sql.md)). Depois confere as ligações e as regras do domínio.
4. Mostra de quem é e o que tem. A família confirma, e o diário inteiro é trocado em uma transação.

O diário guardado só muda no passo 4. Se a troca falhar no meio, ele fica como estava.

**O custo da derivação**

Medido em 26/12/2026 em um servidor (Xeon Platinum 8581C, 2,1 GHz), com o OpenSSL do Node 24. É a mediana de cinco vezes.

| Derivação | Tempo |
|---|---|
| **scrypt, N = 2^16, r = 8, p = 2 (64 MiB)**, a escolhida | 300 ms |
| scrypt, N = 2^15, r = 8, p = 3 (32 MiB) | 202 ms |
| scrypt, N = 2^17, r = 8, p = 1 (128 MiB) | 358 ms |
| PBKDF2-SHA-256, 600 mil voltas, como no protótipo | 108 ms |
| Argon2id, 19 MiB, 2 voltas | 24 ms |

As três combinações de scrypt estão entre as que a [OWASP recomenda](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt). A de 64 MiB fica no meio: cara para quem testa senhas e sem pedir 128 MiB a um celular simples. **Falta medir em aparelho.** Se ficar lento demais em um celular antigo, o custo pode baixar sem mudar o formato, porque vai no cabeçalho.

O leitor aceita N de 2^14 a 2^18, r = 8 e p de 1 a 4. O limite existe porque o custo é gasto antes de o selo ser conferido, e um arquivo alterado poderia pedir memória demais.

**Opções consideradas**

- PBKDF2, como no protótipo: quase não usa memória, e placas de vídeo testam muitas senhas ao mesmo tempo.
- Argon2id: seria a primeira escolha da OWASP. Mas o módulo `crypto` do Node 22, que o projeto aceita, não tem Argon2, e os testes deixariam de rodar nele. O ganho sobre o scrypt não compensa agora.
- `expo-crypto`, que já está no app: cifra com AES-GCM, mas não deriva chave de senha. Seriam duas bibliotecas para um arquivo.
- `@noble/hashes`, só em JavaScript: não traria código nativo. Mas o Hermes não compila o código durante o uso. No Hermes 0.12, no mesmo servidor, 20 mil voltas de PBKDF2 levaram 0,68 s, o que dá uns 20 s para 600 mil. O scrypt com N = 2^12 levou 0,46 s, o que dá uns 15 s para o custo escolhido. Em um celular seria mais.
- Copiar o arquivo do banco e trocar a chave dele: prenderia a cópia ao formato do SQLCipher e não deixaria conferir o conteúdo com as regras.

**Consequências**

- Uma senha errada e um arquivo alterado dão o mesmo erro, porque o AES-GCM não diz qual foi. A mensagem fala dos dois.
- Sem a senha não há como abrir a cópia, nem por nós. A tela diz isso antes de criar.
- Restaurar substitui o diário. Juntar dois diários fica fora da v1.
- Mudar o formato pede uma versão nova no byte 6, e o app continua lendo as antigas. Um teste guarda uma cópia do formato 1 que precisa abrir sempre.
- Um app antigo recusa uma cópia feita por um mais novo e pede para atualizar.
- Entrou mais código nativo no app, e o iPhone baixa o OpenSSL pronto durante o `pod install`, com a soma conferida.
- A declaração de exportação das lojas precisa considerar também esta cifra ([ADR 0002](0002-banco-cifrado-com-sqlcipher.md)).
