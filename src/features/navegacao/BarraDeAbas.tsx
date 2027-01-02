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

import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE, type Color } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { ABAS } from './abas'

/** Largura de “Registrar”, a palavra mais longa da barra, com a letra no tamanho normal. */
const PALAVRA_MAIS_LONGA = 58
const COLUNAS = ABAS.length + 1
const LARGURA_MAXIMA = 640

type Props = Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'>

/** As abas e, ao lado delas, o botão que abre um novo registro. */
export function BarraDeAbas({ state, emitter, navigateToTab }: Props) {
  const cores = useColors()
  const router = useRouter()
  const { navigation: navegacao } = useTextos()
  const { width, fontScale } = useWindowDimensions()
  const margens = useSafeAreaInsets()
  const largura = Math.min(width - margens.left - margens.right, LARGURA_MAXIMA)

  // Quando a letra cresce, cinco colunas partiriam as palavras. Aí os itens ficam sem ícone e
  // ocupam quantas linhas precisarem.
  const emColunas = (largura - 2 * SPACE.xs) / COLUNAS >= PALAVRA_MAIS_LONGA * fontScale + SPACE.xs

  const tocarNaAba = (chave: string, atual: boolean) => {
    const evento = emitter.emit({ type: 'tabPress', target: chave, canPreventDefault: true })
    if (!atual && !evento.defaultPrevented) navigateToTab(chave)
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[estilos.barra, { backgroundColor: cores.card, borderColor: cores.separator }]}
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
            const rotulo = navegacao.tabs[aba.nome]

            return (
              <Item
                key={key}
                rotulo={rotulo}
                icone={emColunas ? aba.icone : undefined}
                cor={atual ? 'accent' : 'textSecondary'}
                fundo={atual ? 'accentSubtle' : 'card'}
                marca={atual ? 'accent' : undefined}
                emColuna={emColunas}
                aoTocar={() => tocarNaAba(key, atual)}
                acessibilidade={{
                  // O VoiceOver não anuncia o papel “tab”, então a posição vai no rótulo.
                  ...(Platform.OS === 'ios'
                    ? {
                        accessibilityRole: 'button',
                        accessibilityLabel: navegacao.iosTabLabel(rotulo, posicao + 1, ABAS.length),
                      }
                    : { accessibilityRole: 'tab' }),
                  accessibilityState: { selected: atual },
                }}
              />
            )
          })}
        </View>
        <Item
          rotulo={navegacao.addEntry}
          icone={emColunas ? Plus : undefined}
          cor="textOnAction"
          fundo="action"
          fundoPressionado="actionPressed"
          emColuna={emColunas}
          aoTocar={() => router.navigate('/novo-registro')}
          acessibilidade={{
            accessibilityRole: 'button',
            accessibilityHint: navegacao.addEntryHint,
          }}
        />
      </View>
    </SafeAreaView>
  )
}

type PropsDoItem = {
  rotulo: string
  icone?: LucideIcon
  cor: Color
  fundo: Color
  fundoPressionado?: Color
  /** O traço que mostra a aba atual também para quem não distingue a cor. */
  marca?: Color
  emColuna: boolean
  aoTocar: () => void
  acessibilidade: AccessibilityProps
}

function Item({
  rotulo,
  icone,
  cor,
  fundo,
  fundoPressionado = 'accentSubtle',
  marca,
  emColuna,
  aoTocar,
  acessibilidade,
}: PropsDoItem) {
  const cores = useColors()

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
      {icone && <Icon glyph={icone} color={cor} size={22} />}
      <AppText variant="tag" color={cor} style={estilos.rotulo}>
        {rotulo}
      </AppText>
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
    padding: SPACE.xs,
  },
  emLinhas: { flexWrap: 'wrap' },
  abasEmColunas: { flex: ABAS.length, flexDirection: 'row' },
  // Sem o limite, as abas passariam da borda da tela em vez de quebrar a linha.
  abasEmLinhas: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', flexDirection: 'row' },
  item: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingBottom: SPACE.s,
    paddingHorizontal: SPACE.m,
    borderRadius: RADIUS.button,
  },
  coluna: { flex: 1, justifyContent: 'flex-start', paddingHorizontal: 0 },
  marca: { height: 3, width: SPACE.xl, borderRadius: RADIUS.tag },
  rotulo: { textAlign: 'center' },
})
