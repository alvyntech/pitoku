import { useRouter } from 'expo-router'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import type { LucideIcon } from 'lucide-react-native'
import Plus from 'lucide-react-native/icons/plus'
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type AccessibilityProps,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icone } from '@/design-system/Icon'
import { Texto } from '@/design-system/AppText'
import { ESPACO, RAIO, TOQUE_MINIMO, type Cor } from '@/design-system/tokens'
import { useCores } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { ABAS } from './abas'

/** Largura de “Registrar”, a palavra mais longa da barra, com a letra no tamanho normal. */
const PALAVRA_MAIS_LONGA = 58
const COLUNAS = ABAS.length + 1
const LARGURA_MAXIMA = 640

type Props = Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'>

/** As abas e, ao lado delas, o botão que abre um novo registro. */
export function BarraDeAbas({ state, emitter, navigateToTab }: Props) {
  const cores = useCores()
  const router = useRouter()
  const { navegacao } = useTextos()
  const { width, fontScale } = useWindowDimensions()
  const margens = useSafeAreaInsets()
  const largura = Math.min(width - margens.left - margens.right, LARGURA_MAXIMA)

  // Quando a letra cresce, cinco colunas partiriam as palavras. Aí os itens ficam sem ícone e
  // ocupam quantas linhas precisarem.
  const emColunas =
    (largura - 2 * ESPACO.pp) / COLUNAS >= PALAVRA_MAIS_LONGA * fontScale + ESPACO.pp

  const tocarNaAba = (chave: string, atual: boolean) => {
    const evento = emitter.emit({ type: 'tabPress', target: chave, canPreventDefault: true })
    if (!atual && !evento.defaultPrevented) navigateToTab(chave)
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[estilos.barra, { backgroundColor: cores.cartao, borderColor: cores.linha }]}
    >
      <View style={[estilos.itens, !emColunas && estilos.emLinhas]}>
        <View
          accessibilityRole="tablist"
          style={emColunas ? estilos.abasEmColunas : [estilos.abasEmLinhas, estilos.emLinhas]}
        >
          {state.routes.map(({ key, name }, posicao) => {
            const aba = ABAS.find(({ rota }) => rota === name)
            if (!aba) return null
            const atual = posicao === state.index
            const rotulo = navegacao.abas[aba.nome]

            return (
              <Item
                key={key}
                rotulo={rotulo}
                icone={emColunas ? aba.icone : undefined}
                cor={atual ? 'destaque' : 'textoSecundario'}
                fundo={atual ? 'destaqueSuave' : 'cartao'}
                marca={atual ? 'destaque' : undefined}
                emColuna={emColunas}
                aoTocar={() => tocarNaAba(key, atual)}
                acessibilidade={{
                  // O VoiceOver não anuncia o papel “tab”, então a posição vai no rótulo.
                  ...(Platform.OS === 'ios'
                    ? {
                        accessibilityRole: 'button',
                        accessibilityLabel: navegacao.abaNoIOS(rotulo, posicao + 1, ABAS.length),
                      }
                    : { accessibilityRole: 'tab' }),
                  accessibilityState: { selected: atual },
                }}
              />
            )
          })}
        </View>
        <Item
          rotulo={navegacao.registrar}
          icone={emColunas ? Plus : undefined}
          cor="textoSobreAcao"
          fundo="acao"
          fundoPressionado="acaoPressionada"
          emColuna={emColunas}
          aoTocar={() => router.navigate('/novo-registro')}
          acessibilidade={{
            accessibilityRole: 'button',
            accessibilityHint: navegacao.dicaDeRegistrar,
          }}
        />
      </View>
    </SafeAreaView>
  )
}

type PropsDoItem = {
  rotulo: string
  icone?: LucideIcon
  cor: Cor
  fundo: Cor
  fundoPressionado?: Cor
  /** O traço que mostra a aba atual também para quem não distingue a cor. */
  marca?: Cor
  emColuna: boolean
  aoTocar: () => void
  acessibilidade: AccessibilityProps
}

function Item({
  rotulo,
  icone,
  cor,
  fundo,
  fundoPressionado = 'destaqueSuave',
  marca,
  emColuna,
  aoTocar,
  acessibilidade,
}: PropsDoItem) {
  const cores = useCores()

  return (
    <Pressable
      {...acessibilidade}
      onPress={aoTocar}
      style={({ pressed }) => [
        estilos.item,
        emColuna && estilos.coluna,
        { backgroundColor: cores[pressed ? fundoPressionado : fundo] },
      ]}
    >
      <View style={[estilos.marca, { backgroundColor: marca ? cores[marca] : 'transparent' }]} />
      {icone && <Icone desenho={icone} cor={cor} tamanho={22} />}
      <Texto variante="etiqueta" cor={cor} estilo={estilos.rotulo}>
        {rotulo}
      </Texto>
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  barra: { borderTopWidth: 1 },
  itens: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    padding: ESPACO.pp,
  },
  emLinhas: { flexWrap: 'wrap' },
  abasEmColunas: { flex: ABAS.length, flexDirection: 'row' },
  // Sem o limite, as abas passariam da borda da tela em vez de quebrar a linha.
  abasEmLinhas: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', flexDirection: 'row' },
  item: {
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACO.pp,
    paddingBottom: ESPACO.p,
    paddingHorizontal: ESPACO.m,
    borderRadius: RAIO.botao,
  },
  coluna: { flex: 1, justifyContent: 'flex-start', paddingHorizontal: 0 },
  marca: { height: 3, width: ESPACO.gg, borderRadius: RAIO.etiqueta },
  rotulo: { textAlign: 'center' },
})
