# O banco local é cifrado com SQLCipher

O conteúdo do diário é sensível, e um aparelho pode ser emprestado, perdido ou vendido. Decidimos guardar tudo em `expo-sqlite` com `useSQLCipher` ligado e a chave no cofre do sistema (Keychain no iPhone, Keystore no Android).

**Consequências**

- O app **não roda no Expo Go**. O desenvolvimento usa um build próprio (`expo prebuild` e dev client).
- Se o binário sair sem o SQLCipher, `PRAGMA key` não faz nada e **não dá erro**: o banco fica aberto ([documentação do Expo](https://docs.expo.dev/versions/latest/sdk/sqlite/)). O app confere `PRAGMA cipher_version` ao abrir e se recusa a gravar se vier vazio, e um teste no build confere o mesmo.
- Sem a chave, o banco não abre. O backup do sistema pode levar o arquivo para um aparelho novo sem levar a chave. O tratamento desse caso está em aberto no [plano técnico](../drafts/01-plano-tecnico-v1.md#em-aberto).
- Na web, o SQLCipher não existe. A versão web serve só para demonstração, com dados fictícios.
- O app passa a usar criptografia própria do banco e da cópia. A declaração de exportação das lojas precisa considerar isso.

Fonte: [PRD, seção 6.1](../prd-pitoku.md#61-stack-recomendada-alinhada-ao-núcleo-tralalá).
