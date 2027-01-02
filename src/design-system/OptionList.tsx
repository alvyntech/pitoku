import Circle from 'lucide-react-native/icons/circle'
import CircleCheck from 'lucide-react-native/icons/circle-check'
import Square from 'lucide-react-native/icons/square'
import SquareCheck from 'lucide-react-native/icons/square-check'
import { Platform, Pressable, StyleSheet, View, type AccessibilityProps } from 'react-native'

import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from './tokens'
import { useColors } from './useColors'

type Option<Value> = { value: Value; rotulo: string; ajuda?: string }

type Props<Value> = { label: string; options: readonly Option<Value>[] } & (
  | { multiple?: false; selected: Value | null; onSelect: (value: Value) => void }
  | { multiple: true; selectedValues: readonly Value[]; onSelect: (values: Value[]) => void }
)

/**
 * No iPhone, o React Native fala “radio button”, “checkbox” e “checked” em inglês, porque as traduções dele
 * vêm vazias. Estes papéis e estados são do próprio VoiceOver, que os diz no idioma do aparelho.
 */
const forScreenReader = (multiple: boolean, checked: boolean): AccessibilityProps =>
  Platform.OS === 'ios'
    ? multiple
      ? { accessibilityRole: 'switch', accessibilityState: { checked } }
      : { accessibilityRole: 'button', accessibilityState: { selected: checked } }
    : {
        accessibilityRole: multiple ? 'checkbox' : 'radio',
        accessibilityState: { checked },
      }

/** Uma escolha só, ou várias com `multiple`. A linha inteira é o alvo. */
export function OptionList<Value extends string>(props: Props<Value>) {
  const colors = useColors()
  const { label, options, multiple } = props

  const isSelected = (value: Value) =>
    props.multiple ? props.selectedValues.includes(value) : props.selected === value

  const select = (value: Value) => {
    if (!props.multiple) props.onSelect(value)
    else if (isSelected(value)) props.onSelect(props.selectedValues.filter((v) => v !== value))
    else props.onSelect([...props.selectedValues, value])
  }

  return (
    <View
      accessibilityRole={multiple ? undefined : 'radiogroup'}
      accessibilityLabel={multiple ? undefined : label}
      style={styles.list}
    >
      <AppText variant="label">{label}</AppText>
      {options.map((option) => {
        const checked = isSelected(option.value)
        const glyph = multiple ? (checked ? SquareCheck : Square) : checked ? CircleCheck : Circle

        return (
          <Pressable
            key={option.value}
            {...forScreenReader(multiple === true, checked)}
            onPress={() => select(option.value)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: checked || pressed ? colors.accentSubtle : colors.card,
                borderColor: checked ? colors.accent : colors.outline,
              },
            ]}
          >
            <Icon glyph={glyph} color={checked ? 'accent' : 'outline'} size={22} />
            <View style={styles.texts}>
              <AppText variant={checked ? 'label' : 'body'} color={checked ? 'accent' : 'text'}>
                {option.rotulo}
              </AppText>
              {option.ajuda && (
                <AppText variant="caption" color="textSecondary">
                  {option.ajuda}
                </AppText>
              )}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { gap: SPACE.s },
  option: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    paddingVertical: SPACE.s,
    paddingHorizontal: SPACE.m,
    borderWidth: 1,
    borderRadius: RADIUS.field,
  },
  texts: { flex: 1 },
})
