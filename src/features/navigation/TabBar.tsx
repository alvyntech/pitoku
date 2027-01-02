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
import { useTexts } from '@/features/region/RegionProvider'
import { TABS } from './tabs'

/** Largura de “Registrar”, a palavra mais longa da barra, com a letra no tamanho normal. */
const LONGEST_WORD = 58
const COLUMNS = TABS.length + 1
const MAX_WIDTH = 640

type Props = Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'>

/** As abas e, ao lado delas, o botão que abre um novo registro. */
export function TabBar({ state, emitter, navigateToTab }: Props) {
  const colors = useColors()
  const router = useRouter()
  const { navigation } = useTexts()
  const { width, fontScale } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const availableWidth = Math.min(width - insets.left - insets.right, MAX_WIDTH)

  // Quando a letra cresce, cinco colunas partiriam as palavras. Aí os itens ficam sem ícone e
  // ocupam quantas linhas precisarem.
  const inColumns = (availableWidth - 2 * SPACE.xs) / COLUMNS >= LONGEST_WORD * fontScale + SPACE.xs

  const pressTab = (key: string, current: boolean) => {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true })
    if (!current && !event.defaultPrevented) navigateToTab(key)
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.separator }]}
    >
      <View style={[styles.items, !inColumns && styles.inRows]}>
        <View
          accessibilityRole="tablist"
          style={inColumns ? styles.tabsInColumns : [styles.tabsInRows, styles.inRows]}
        >
          {state.routes.map(({ key, name }, index) => {
            const tab = TABS.find(({ route }) => route === name)
            if (!tab) return null
            const current = index === state.index
            const label = navigation.tabs[tab.name]

            return (
              <Item
                key={key}
                label={label}
                icon={inColumns ? tab.icon : undefined}
                color={current ? 'accent' : 'textSecondary'}
                background={current ? 'accentSubtle' : 'card'}
                indicator={current ? 'accent' : undefined}
                inColumn={inColumns}
                onPress={() => pressTab(key, current)}
                accessibility={{
                  // O VoiceOver não anuncia o papel “tab”, então a posição vai no rótulo.
                  ...(Platform.OS === 'ios'
                    ? {
                        accessibilityRole: 'button',
                        accessibilityLabel: navigation.iosTabLabel(label, index + 1, TABS.length),
                      }
                    : { accessibilityRole: 'tab' }),
                  accessibilityState: { selected: current },
                }}
              />
            )
          })}
        </View>
        <Item
          label={navigation.addEntry}
          icon={inColumns ? Plus : undefined}
          color="textOnAction"
          background="action"
          pressedBackground="actionPressed"
          inColumn={inColumns}
          onPress={() => router.navigate('/novo-registro')}
          accessibility={{
            accessibilityRole: 'button',
            accessibilityHint: navigation.addEntryHint,
          }}
        />
      </View>
    </SafeAreaView>
  )
}

type ItemProps = {
  label: string
  icon?: LucideIcon
  color: Color
  background: Color
  pressedBackground?: Color
  /** O traço que mostra a aba atual também para quem não distingue a cor. */
  indicator?: Color
  inColumn: boolean
  onPress: () => void
  accessibility: AccessibilityProps
}

function Item({
  label,
  icon,
  color,
  background,
  pressedBackground = 'accentSubtle',
  indicator,
  inColumn,
  onPress,
  accessibility,
}: ItemProps) {
  const colors = useColors()

  return (
    <Pressable
      {...accessibility}
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        inColumn && styles.column,
        { backgroundColor: colors[pressed ? pressedBackground : background] },
      ]}
    >
      <View
        style={[
          styles.indicator,
          { backgroundColor: indicator ? colors[indicator] : 'transparent' },
        ]}
      />
      {icon && <Icon glyph={icon} color={color} size={22} />}
      <AppText variant="tag" color={color} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1 },
  items: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: SPACE.xs,
  },
  inRows: { flexWrap: 'wrap' },
  tabsInColumns: { flex: TABS.length, flexDirection: 'row' },
  // Sem o limite, as abas passariam da borda da tela em vez de quebrar a linha.
  tabsInRows: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', flexDirection: 'row' },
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
  column: { flex: 1, justifyContent: 'flex-start', paddingHorizontal: 0 },
  indicator: { height: 3, width: SPACE.xl, borderRadius: RADIUS.tag },
  label: { textAlign: 'center' },
})
