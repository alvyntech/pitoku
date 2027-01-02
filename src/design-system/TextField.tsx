import { useId, useState, type ComponentRef, type Ref } from 'react'
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native'

import { ErrorMessage } from './ErrorMessage'
import { AppText } from './AppText'
import { SPACE, RADIUS, TYPOGRAPHY, MIN_TOUCH_SIZE } from './tokens'
import { useColors } from './useColors'

type Props = {
  /** Para levar o foco ao campo, com `focus()`. */
  ref?: Ref<ComponentRef<typeof TextInput>>
  label: string
  value: string
  onChange: (value: string) => void
  example?: string
  help?: string
  error?: string
  multiline?: boolean
  /** O resto do teclado: tipo, preenchimento automático, tecla de envio. */
  keyboard?: Pick<
    TextInputProps,
    | 'autoCapitalize'
    | 'autoComplete'
    | 'autoCorrect'
    | 'inputMode'
    | 'maxLength'
    | 'onSubmitEditing'
    | 'returnKeyType'
    | 'secureTextEntry'
  >
}

export function TextField({
  ref,
  label,
  value,
  onChange,
  example,
  help,
  error,
  multiline = false,
  keyboard,
}: Props) {
  const colors = useColors()
  const labelId = useId()
  const [focused, setFocused] = useState(false)
  const border = error ? colors.danger : focused ? colors.accent : colors.outline

  return (
    <View style={styles.group}>
      <AppText variant="label" id={labelId}>
        {label}
      </AppText>
      <TextInput
        {...keyboard}
        ref={ref}
        // No Android, um accessibilityLabel no campo pode ser lido no lugar do que a pessoa escreveu.
        {...(Platform.OS === 'android'
          ? { accessibilityLabelledBy: labelId }
          : { accessibilityLabel: label })}
        accessibilityHint={[error, help].filter(Boolean).join(' ') || undefined}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={example}
        placeholderTextColor={colors.textSecondary}
        cursorColor={colors.accent}
        multiline={multiline}
        style={[
          styles.field,
          multiline && styles.multiline,
          { color: colors.text, backgroundColor: colors.card, borderColor: border },
        ]}
      />
      {error && <ErrorMessage text={error} />}
      {help && (
        <AppText variant="caption" color="textSecondary">
          {help}
        </AppText>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: SPACE.s },
  field: {
    fontFamily: TYPOGRAPHY.body.fontFamily,
    fontWeight: TYPOGRAPHY.body.fontWeight,
    fontSize: TYPOGRAPHY.body.fontSize,
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    paddingVertical: SPACE.m,
    paddingHorizontal: SPACE.m,
    borderWidth: 1.5,
    borderRadius: RADIUS.field,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
})
