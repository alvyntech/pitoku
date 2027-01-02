import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useTexts } from '@/features/region/RegionProvider'

const NONE = ''

type Props<Value extends string> = {
  label: string
  options: readonly { value: Value; label: string }[]
  selected: Value | null
  onSelect: (value: Value | null) => void
}

/** Uma escolha que pode ficar em branco. A lista abre em uma folha, para o formulário caber na tela. */
export function ChoiceField<Value extends string>({
  label,
  options,
  selected,
  onSelect,
}: Props<Value>) {
  const { entry, navigation } = useTexts()
  const [open, setOpen] = useState(false)
  const value = options.find((option) => option.value === selected)?.label ?? entry.notGiven

  return (
    <View style={styles.group}>
      <AppText variant="label">{label}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={value}
        a11yLabel={`${value}. ${label}`}
        onPress={() => {
          Keyboard.dismiss()
          setOpen(true)
        }}
      />
      <Sheet
        visible={open}
        title={entry.selectOption}
        closeText={navigation.close}
        onClose={() => setOpen(false)}
      >
        <OptionList<Value | typeof NONE>
          label={label}
          options={[{ value: NONE, label: entry.notGiven }, ...options]}
          selected={selected ?? NONE}
          onSelect={(next) => {
            setOpen(false)
            onSelect(next === NONE ? null : next)
          }}
        />
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({ group: { gap: SPACE.s } })
