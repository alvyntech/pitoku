# Componentes próprios, sem biblioteca de estilo

O plano propunha gluestack-ui e NativeWind, como no Tralalá. Em 26/12/2026 testamos os dois com o Expo SDK 58, gerando o bundle de iOS e Android. Decidimos escrever os componentes com o `StyleSheet` do React Native e guardar cores, espaços, raios e textos em [`tokens.ts`](../../src/design-system/tokens.ts). São poucos componentes, e assim atualizar o Expo não depende de uma biblioteca de estilo acompanhar cada versão.

**O que o teste mostrou**

| Conjunto | Bundle | Problema |
|---|---|---|
| NativeWind 5.0.0-rc.2 e gluestack-ui 5 | 4,2 MB | Só gera o bundle com o `lightningcss` preso na 1.30.1. A [documentação](https://www.nativewind.dev/v5/getting-started/installation) diz que a versão ainda não é para produção |
| NativeWind 4.2.7 e gluestack-ui 5 | 3,8 MB | O gluestack-ui 5 é feito para o NativeWind 5 ou o UniWind |
| NativeWind 4.2.7 sozinho | 3,6 MB | A documentação cita suporte até o SDK 57. Usa o Tailwind 3 e pede migração quando a versão 5 sair |
| `StyleSheet` | 2,5 MB | Nenhum |

Com o gluestack-ui, o `expo-doctor` também avisou que ele não foi testado na nova arquitetura do React Native. O teste foi só de bundle: nenhum dos conjuntos rodou em aparelho.

**Consequências**

- Papéis, estados e anúncios para o leitor de tela são responsabilidade nossa. Os testes conferem o que dá para ver sem aparelho.
- Telas do Tralalá não entram copiadas: as classes do Tailwind precisam virar estilos.
- Os ícones vêm do Lucide, como no protótipo, e pedem `react-native-svg`.
- As fontes vão dentro do app pelo plugin do `expo-font`, sem baixar nem esperar carregar. No iPhone, a interface usa a fonte do sistema.
