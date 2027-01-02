import { setStringAsync } from 'expo-clipboard'
import Check from 'lucide-react-native/icons/check'
import Copy from 'lucide-react-native/icons/copy'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { summaryText, type Summary } from '@/domain/summary'
import { useTexts } from '@/features/region/RegionProvider'

/** Tudo o que o resumo tem, com a letra do sistema e sem os cortes da folha. */
export function FullText({ summary, onClose }: { summary: Summary; onClose: () => void }) {
  const { meeting, navigation } = useTexts()
  const { copy } = meeting
  const text = summaryText(summary)
  // Se o diário mudar com a folha aberta, o que está copiado já não é este texto.
  const [copied, setCopied] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const alreadyCopied = copied === text
  useIosAnnouncement(alreadyCopied ? copy.copied : undefined)

  async function onCopy() {
    setFailed(false)
    try {
      // Sem mostrar o texto no aviso do Android nem mandar para os outros aparelhos da Apple.
      await setStringAsync(text, { android: { isSensitive: true }, ios: { localOnly: true } })
      setCopied(text)
    } catch {
      setCopied(null)
      setFailed(true)
    }
  }

  return (
    <Sheet visible title={meeting.preview.fullText} closeText={navigation.close} onClose={onClose}>
      <AppText color="textSecondary">{copy.before}</AppText>
      {failed && <ErrorMessage text={copy.failed} />}
      <View accessibilityLiveRegion="polite">
        <Button
          variant="secondary"
          icon={alreadyCopied ? Check : Copy}
          label={alreadyCopied ? copy.copied : copy.copy}
          onPress={() => void onCopy()}
        />
      </View>
      {/* Os itens têm uma linha só. No texto, uma linha em branco sempre separa duas partes. */}
      {text.split('\n\n').map((part, i) => {
        const [title, ...lines] = part.split('\n')
        return (
          <View key={i} style={styles.part}>
            <AppText variant={lines.length > 0 ? 'label' : 'body'} header={lines.length > 0}>
              {title}
            </AppText>
            {lines.length > 0 && <AppText>{lines.join('\n')}</AppText>}
          </View>
        )
      })}
    </Sheet>
  )
}

const styles = StyleSheet.create({ part: { gap: SPACE.xs } })
