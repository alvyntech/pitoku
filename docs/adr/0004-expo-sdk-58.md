# O app começa no Expo SDK 58

O Tralalá usa o SDK 54, e parte do código dele pode servir ao Pitoku. Em 26/12/2026 a versão estável do Expo é a 58.1.5, com React Native 0.88 e React 19.3, e a 59 ainda está em teste (`next` no npm). Decidimos começar na 58, porque o app ainda não tem código para migrar e cada versão pulada agora viraria uma migração mais tarde, já com o diário das famílias dentro.

**Opções consideradas**

- SDK 54, a mesma do Tralalá: o código seria copiado sem ajuste, mas o Pitoku nasceria quatro versões atrás.
- SDK 59: evitaria a próxima atualização, mas é uma versão de teste e pode mudar antes de sair.

**Consequências**

- Código trazido do Tralalá não é copiado direto. Confira antes a documentação da versão 58 de cada biblioteca.
- O aparelho precisa de Android 7 ou iOS 16.4, no mínimo. Para compilar para iPhone é preciso o Xcode 26.4 ou mais novo ([tabela de versões](https://docs.expo.dev/versions/v58.0.0/)).
- Bibliotecas nativas entram com `npx expo install`, que escolhe a versão compatível. `npx expo install --check` e `npx expo-doctor` conferem o conjunto.
- gluestack-ui e NativeWind, propostos no plano técnico, foram testados com esta versão e ficaram de fora ([ADR 0006](0006-estilos-sem-biblioteca.md)).
