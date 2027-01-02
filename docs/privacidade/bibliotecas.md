# Bibliotecas do app

O que vai dentro do Pitoku e o que cada biblioteca pode fazer com a rede. **Nenhuma coleta dados, pelo que o código mostra.** Falta a prova na prática: uma captura de rede com o app em um aparelho.

Auditoria de 26/12/2026, sobre as versões do `package-lock.json`. Em 31/12/2026 entraram `expo-print` e `expo-clipboard`, e em 02/01/2027, `expo-symbols`. Foram olhadas todas as bibliotecas de `dependencies` e todas as que o Expo liga ao código nativo. O teste [`privacy.test.ts`](../../tests/privacy.test.ts) falha se entrar ou sair uma sem mudar esta página.

## O que foi conferido

| Verificação | Resultado |
|---|---|
| Nomes de ferramentas de medição, anúncio e relato de erros no `package-lock.json` | Nenhuma |
| Chamadas de rede em `src/` e `app/` | Nenhuma |
| Endereços da internet em `src/` e `app/` | Os canais oficiais e as fontes da Ajuda, em `src/regions/`, e a política de privacidade, na tela Sobre. Abrem no navegador, com um toque. O e-mail de contato abre o app de e-mail. Os textos das licenças trazem endereços, mas não são links |
| Endereços no bundle exportado de iOS e Android | Os da Ajuda, o da política e os escritos nos textos das licenças. Os outros são comentários, mensagens de erro e caminhos que só valem no Expo Go ou no desenvolvimento |
| Arquivos `PrivacyInfo.xcprivacy` das bibliotecas que têm um | Todos declaram que não coletam nem rastreiam |
| Permissões no Android, pelos manifestos do projeto e das bibliotecas | Veja [abaixo](#permissões-no-android) |
| Atualização do app pela internet, fora das lojas | Desligada: `expo-updates` não está instalado |

## Bibliotecas que o projeto escolheu

“Pode usar” quer dizer que o código sabe usar a rede se alguém pedir. O Pitoku não pede.

| Biblioteca | Para que serve | Rede |
|---|---|---|
| `@expo-google-fonts/inter` | Letra Inter. O arquivo vai dentro do app | Não usa |
| `@expo-google-fonts/montserrat` | Letra Montserrat. O arquivo vai dentro do app | Não usa |
| `@react-native-community/datetimepicker` | Calendário do sistema | Não usa |
| `expo` | Base do Expo | Pode usar, com `fetch` |
| `expo-clipboard` | Copiar o texto completo do resumo. O Pitoku nunca lê o que está copiado | Não usa |
| `expo-constants` | Nome e versão do app. A tela Sobre mostra a versão | Não usa. Veja [o identificador](#um-identificador-que-não-é-criado) |
| `expo-crypto` | Bytes aleatórios da chave do banco | Não usa |
| `expo-dev-client` | Build de desenvolvimento | Só no desenvolvimento |
| `expo-file-system` | Escolher, ler e gravar a cópia, e apagar temporários | Pode usar, para baixar e enviar arquivos |
| `expo-font` | Carregar as letras | Não usa |
| `expo-linking` | Links que abrem o app | Não usa |
| `expo-print` | Transformar a folha do resumo em PDF, com o motor de páginas do sistema | Pode usar, se a página pedir algo de fora ou se receber o endereço de um PDF. A do Pitoku não pede nada, e a política de segurança dela barra |
| `expo-router` | Navegação entre telas | Não usa no app. Tem código para sites |
| `expo-secure-store` | Guardar a chave do banco no cofre | Não usa |
| `expo-sharing` | Folha de compartilhamento | Só ao receber um link de outro app, o que o Pitoku não faz |
| `expo-splash-screen` | Imagem de abertura | Não usa |
| `expo-sqlite` | O banco, com SQLCipher | Não usa |
| `expo-status-bar` | Cor da barra de status | Não usa |
| `expo-symbols` | Ícones das abas no Android. A fonte deles, Material Symbols, vai dentro do app | Não usa |
| `expo-system-ui` | Cor de fundo da janela. Guarda essa cor no aparelho | Não usa |
| `lucide-react-native` | Ícones | Não usa |
| `react` | Interface | Não usa |
| `react-dom` | Exigida pelo Expo Router, para a web | Não vai para iOS nem Android |
| `react-native` | Base do app | Pode usar, com `fetch`, `WebSocket` e imagens de fora |
| `react-native-gesture-handler` | Gestos | Não usa |
| `react-native-nitro-modules` | Ligação nativa da biblioteca de cifra | Não usa |
| `react-native-quick-base64` | Apoio da biblioteca de cifra | Não usa |
| `react-native-quick-crypto` | Cifra da cópia, com o OpenSSL dentro do app | Não usa. O OpenSSL é baixado ao compilar, e não no aparelho |
| `react-native-reanimated` | Animações | Não usa |
| `react-native-safe-area-context` | Margens do aparelho | Não usa |
| `react-native-screens` | Telas nativas | Não usa |
| `react-native-svg` | Desenhos | Pode usar, para imagens de fora |
| `react-native-worklets` | Apoio das animações | Pode usar, com `fetch` |

## Bibliotecas nativas que vêm junto

O Expo as liga ao app por causa das de cima.

| Biblioteca | Para que serve | Rede |
|---|---|---|
| `@expo/dom-webview` | Páginas dentro do app. O Pitoku não tem nenhuma | Pode usar |
| `@expo/log-box` | Tela de erro do desenvolvimento | Só no desenvolvimento |
| `expo-asset` | Imagens e letras que vêm no app | Pode usar, para arquivos de fora. Os do Pitoku vão dentro do app |
| `expo-dev-launcher` | Abrir o build de desenvolvimento | Só no desenvolvimento. Veja [abaixo](#o-que-é-só-de-desenvolvimento) |
| `expo-dev-menu` | Menu de desenvolvimento | Só no desenvolvimento |
| `expo-dev-menu-interface` | Apoio do menu | Só no desenvolvimento |
| `expo-glass-effect` | Efeito de vidro do iPhone. O Pitoku não usa | Não usa |
| `expo-json-utils` | Apoio para ler JSON | Não usa |
| `expo-keep-awake` | Manter a tela ligada. O Pitoku não usa | Não usa |
| `expo-manifests` | Apoio do desenvolvimento | Não usa |
| `expo-modules-core` | Base dos módulos do Expo | Não usa |
| `expo-modules-jsi` | Base dos módulos do Expo | Não usa |
| `expo-updates-interface` | Só a interface de atualização. Quem baixa seria o `expo-updates`, que não está instalado | Não usa |

## O que é só de desenvolvimento

O `expo-dev-launcher` procura o computador na rede local, permite entrar na conta Expo e traz o leitor de QR do Google. É do build de desenvolvimento, e não do que as famílias recebem:

- **iPhone:** `expo-dev-launcher` e `expo-dev-menu` são marcados como `debugOnly`.
- **Android:** o build de lançamento compila uma versão vazia, em `src/disableInRelease`.

No `Info.plist` do iPhone, o desenvolvimento também deixa quatro coisas:

| Chave | Para que serve | Quem tira do app das lojas |
|---|---|---|
| NSLocalNetworkUsageDescription | Aviso de rede local | O `expo-dev-launcher`, ao compilar para lançamento, e o nosso plugin |
| NSBonjourServices | Procurar o computador na rede | Os mesmos dois |
| NSAllowsLocalNetworking | Conexão sem cifra na rede local | Só o nosso plugin |
| `exp+pitoku` em CFBundleURLTypes | Abrir o build pelo computador | Só o nosso plugin |

O plugin é o [`store-info-plist.js`](../../plugins/store-info-plist.js). Ele só age com `PITOKU_STORE_BUILD=1`, que o `eas.json` liga em `preview` e `production`. **Nunca envie à loja um build feito sem essa variável**, como o de `npx expo run:ios --configuration Release`: ele leva as duas últimas. No Android, o `exp+pitoku` continua no manifesto.

Tudo isso foi lido no código e no projeto gerado. **Falta abrir um build de lançamento e [conferir](#o-arquivo-final-do-iphone).** Uma família do beta nunca deve receber o build de desenvolvimento.

## Um identificador que não é criado

No iPhone, o `expo-constants` ainda traz uma classe antiga que criaria um número único da instalação e o guardaria no cofre, onde o “Apagar tudo” não chega. Nenhum código instalado chama essa classe. Se um dia chamar, esse número precisa entrar no [apagar tudo](../adr/0009-apagar-tudo-com-marca.md).

## Motivos declarados no iPhone

A Apple pede um motivo para cada uso de certas funções do sistema, como ler a data de um arquivo. O app declara os das bibliotecas em `ios.privacyManifests`, no `app.json`, porque a Apple [nem sempre lê o arquivo de cada uma](https://docs.expo.dev/guides/apple-privacy/).

| Motivo | Para quê | Quem declara |
|---|---|---|
| `C617.1` | Ler a data e o tamanho de arquivos do próprio app | `react-native` |
| `3B52.1` | O mesmo, em arquivos que a pessoa escolheu | `expo-file-system` |
| `0A2A.1` | O mesmo, quando a biblioteca só repassa a função ao app | `expo-file-system` |
| `E174.1` | Ver se há espaço antes de gravar | `expo-file-system` |
| `85F4.1` | Mostrar à pessoa o espaço livre | `expo-file-system` |
| `CA92.1` | Guardar preferências que só o app lê | `expo-constants`, `expo-system-ui` e `react-native` |
| `35F9.1` | Medir o tempo entre dois eventos do app | `react-native` |

Um teste lê o arquivo de cada biblioteca ligada ao app e falha se faltar um motivo. Ele não resolve tudo:

- **Dois motivos não descrevem o Pitoku ao pé da letra.** A Apple reserva o `0A2A.1` a bibliotecas de terceiros, e o app não mostra o espaço livre. Eles estão aqui porque o `expo-file-system` os declara. Se a Apple reclamar, comece por eles.
- **Biblioteca sem arquivo não aparece no teste.** O `expo-sqlite` não traz um, mas o código do SQLCipher consulta datas de arquivos e espaço em disco. `C617.1` e `E174.1` cobrem isso.
- **O `expo-sharing` também não traz.** Ele só usa essas funções para receber arquivos de outros apps, o que o Pitoku não faz. Se um dia fizer, veja se falta o `1C8F.1`.
- **Os binários prontos não foram abertos**, como o OpenSSL e o Hermes. A conferência final é o envio ao App Store Connect.

## Permissões no Android

O manifesto final junta o do projeto, os dos pacotes e os das bibliotecas que o Gradle baixa. **Ele ainda não foi gerado**, porque isso pede o Android SDK. As tabelas vêm da leitura de cada parte.

### Do projeto e dos pacotes

Um teste compara esta tabela com o projeto gerado e com o manifesto de lançamento de cada pacote ligado ao app.

| Permissão | De onde vem | O Pitoku usa? |
|---|---|---|
| `INTERNET` | Modelo do Expo e `expo-file-system` | Não. O desenvolvimento precisa dela |
| `VIBRATE` | Modelo do Expo | Não |
| `SYSTEM_ALERT_WINDOW` | Modelo do Expo, para o menu de desenvolvimento | Não |
| `READ_EXTERNAL_STORAGE`, até o Android 12 | `expo-file-system` | Não. A pasta é escolhida na tela do sistema |
| `WRITE_EXTERNAL_STORAGE`, até o Android 12 | `expo-file-system` | Não, pelo mesmo motivo |

### Das bibliotecas que o Gradle baixa

**O teste não vê estas nem acusa uma nova.** Elas foram achadas ao abrir os manifestos publicados das dependências que os pacotes pedem e das que elas trazem, sem as do build de desenvolvimento.

| Permissão | De onde vem | O Pitoku usa? |
|---|---|---|
| `USE_BIOMETRIC` | `androidx.biometric` 1.1.0, pelo `expo-secure-store` | Não. O app [não pede biometria](../adr/0005-chave-e-backup-do-banco.md) |
| `USE_FINGERPRINT`, o nome antigo da mesma permissão | `androidx.biometric` 1.1.0, pelo `expo-secure-store` | Não, pelo mesmo motivo |
| `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, com o nome do app na frente | `androidx.core` | É interna: impede outros apps de mandar avisos ao Pitoku. Não dá acesso a nada |

As de biometria deixam mostrar o pedido de digital ou rosto do sistema. O app não recebe a digital nem a imagem do rosto.

### O que fazer com elas

O app não pede câmera, microfone, localização, contatos, fotos nem notificações. A de notificações é barrada no `app.json`, mesmo se uma biblioteca pedir. No iPhone, o build de lançamento tira o aviso de rede local, que é [do desenvolvimento](#o-que-é-só-de-desenvolvimento).

**Recomendação:** tirar do build de lançamento as que não são usadas, a começar por `SYSTEM_ALERT_WINDOW` e `INTERNET`. As duas de biometria podem sair com `android.blockedPermissions`: no código do `expo-secure-store`, só o que pede autenticação chega à biometria, e o Pitoku não pede. Sem `INTERNET`, o próprio Android impediria qualquer envio, e o link da Ajuda continuaria abrindo no navegador. O build de desenvolvimento precisa manter `INTERNET` e `SYSTEM_ALERT_WINDOW`. Toda essa mudança pede um teste em aparelho.

## O que esta auditoria não alcança

- Ela lê o código. Só a captura de rede mostra o que o app faz.
- O manifesto final do Android. Antes de cada envio às lojas, confira as permissões do APK ou AAB de lançamento com `apkanalyzer manifest permissions` ou no Google Play Console, e corrija as tabelas [acima](#permissões-no-android).
- O código das bibliotecas do Gradle e do CocoaPods que cada pacote baixa ao compilar não foi lido. Das do Gradle, só os manifestos foram abertos. Os arquivos de build dos pacotes não pedem nenhuma de medição, fora o leitor de QR do desenvolvimento.
- O PDF é desenhado pelo motor de páginas do sistema: o WebView no Android e o WebKit no iPhone. O WebView pode mandar ao Google dados de uso e falhas dele, conforme as opções do aparelho. O Pitoku não configura isso, e a captura de rede precisa olhar.
- Google, Apple e o teclado do aparelho estão fora do app. Veja a [avaliação de impacto](avaliacao-de-impacto.md#o-que-o-pitoku-não-controla).

## O arquivo final do iPhone

Os testes leem o projeto gerado, e não o app compilado. Ainda não houve um build para conferir. Com o `.ipa` de `production`, em qualquer computador com Python:

```bash
unzip -q Pitoku.ipa -d ipa
python3 -c 'import plistlib, pprint, sys; [pprint.pp(plistlib.load(open(f, "rb"))) for f in sys.argv[1:]]' \
  ipa/Payload/Pitoku.app/Info.plist ipa/Payload/Pitoku.app/PrivacyInfo.xcprivacy
find ipa/Payload -iname '*dev*launcher*' -o -iname '*dev*menu*'
find ipa/Payload -name '*.xcprivacy'
```

- [ ] No `Info.plist`, `ITSAppUsesNonExemptEncryption` é `False`
- [ ] `DTXcode` é `2640` ou maior, e o registro do EAS, em “Spin up build environment”, mostra a imagem do `eas.json`. O Expo lista a 27.1 como versão candidata: se a Apple recusar o envio por isso, use `macos-tahoe-26.6-xcode-27.2`
- [ ] Não há nenhuma das [quatro chaves de desenvolvimento](#o-que-é-só-de-desenvolvimento)
- [ ] Cada chave que termina em `UsageDescription` tem um recurso que precisa dela. Hoje o esperado é nenhuma
- [ ] O `PrivacyInfo.xcprivacy` tem os sete [motivos](#motivos-declarados-no-iphone)
- [ ] O primeiro `find` não acha nada. O segundo lista os arquivos das bibliotecas: um motivo que não está na tabela entra nela e no `app.json`

Depois, com o app instalado pelo TestFlight, em um iPhone e em um iPad, com dados fictícios:

- [ ] O envio não trouxe pergunta de criptografia nem e-mail da Apple sobre privacidade
- [ ] `pitoku://components` volta ao início
- [ ] Nenhum pedido de permissão aparece em um uso completo
- [ ] Todos os links abrem: a política, o e-mail de contato e os canais e fontes da Ajuda
- [ ] O app cria o diário, registra e compartilha o PDF. No iPad, confira também o menu de compartilhar, as duas orientações e a tela dividida
- [ ] A [captura de rede](#a-captura-de-rede) está feita

## A captura de rede

Ainda não foi feita: precisa de um build de lançamento e de um aparelho. Para fazer:

1. Instalar um build `preview` ou `production` em um Android e em um iPhone, com dados fictícios.
2. Passar a conexão por um proxy, como o mitmproxy, e registrar também o DNS. Um app pode recusar o certificado do proxy, e o DNS mostra a tentativa mesmo assim.
3. Criar o diário, registrar os seis tipos, cadastrar meta e apoio, revisar a semana, guardar, compartilhar e restaurar uma cópia, compartilhar o resumo em PDF, copiar o texto dele, abrir a Ajuda sem tocar nos links e apagar tudo.
4. Deixar o app aberto por dez minutos, fechar e abrir de novo.
5. Separar o que é do sistema e guardar aqui o resultado, com a versão do app e a data. O esperado é nenhum pedido do Pitoku.
