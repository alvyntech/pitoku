import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Card } from '@/design-system/Card'
import { Sheet } from '@/design-system/Sheet'
import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
// Gerado por npm run licencas.
import { libraries, texts } from './licenses.json'

type Library = (typeof libraries)[number]

export function LicensesScreen() {
  const { about, navigation } = useTexts()
  const [visible, setVisible] = useState(false)
  // Continua aqui ao fechar: no iPhone, a folha ainda aparece enquanto some.
  const [selected, setSelected] = useState<Library | null>(null)

  const open = (library: Library) => {
    setSelected(library)
    setVisible(true)
  }

  return (
    <StackScreen title={about.licenses.title}>
      <AppText>{about.licenses.description}</AppText>
      <Card>
        {libraries.map((library, i) => (
          <LicenseRow key={i} {...library} onPress={() => open(library)} />
        ))}
      </Card>
      <Sheet
        visible={visible}
        title={selected?.name ?? ''}
        closeText={navigation.close}
        onClose={() => setVisible(false)}
      >
        {/* Um texto por parágrafo, para o leitor de tela não ler tudo de uma vez. */}
        {selected &&
          texts[selected.text]!.split('\n\n').map((paragraph, i) => (
            <AppText key={i} variant="caption">
              {paragraph}
            </AppText>
          ))}
      </Sheet>
    </StackScreen>
  )
}

function LicenseRow({ name, license, onPress }: Library & { onPress: () => void }) {
  const colors = useColors()
  const { about } = useTexts()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={about.licenses.hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accentSubtle }]}
    >
      <View style={styles.content}>
        <AppText variant="label">{name}</AppText>
        <AppText variant="caption" color="textSecondary">
          {license}
        </AppText>
      </View>
      <Icon glyph={ChevronRight} color="outline" />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    borderRadius: RADIUS.field,
  },
  content: { flex: 1 },
})
