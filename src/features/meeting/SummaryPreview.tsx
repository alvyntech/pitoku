import FileText from 'lucide-react-native/icons/file-text'
import ZoomIn from 'lucide-react-native/icons/zoom-in'
import ZoomOut from 'lucide-react-native/icons/zoom-out'
import { useState } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/design-system/Button'
import { AppText } from '@/design-system/AppText'
import { SPACE, typography } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { useColors } from '@/design-system/useColors'
import type { AdjustedSummary } from '@/domain/summary-adjustments'
import { PAGE, type SummaryPage } from '@/domain/summary-page'
import type { Period } from '@/domain/period'
import { useTexts } from '@/features/region/RegionProvider'
import { SharePdf } from './SharePdf'
import { PreviewPage } from './PreviewPage'
import { FullText } from './FullText'

type Props = { built: AdjustedSummary & { page: SummaryPage }; period: Period }

/** The page that the school will receive and what was left out of it. */
export function SummaryPreview({ built, period }: Props) {
  const { meeting, summary: summaryTexts } = useTexts()
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const [enlarged, setEnlarged] = useState(false)
  const [showText, setShowText] = useState(false)
  const { page, summary, hiddenCount, staleCount } = built
  const texts = meeting.preview

  // On opening, the screen is already read. The announcement is only for when something changes.
  const status = [
    `${summaryTexts.period(period.start, period.end)}.`,
    page.notice ?? texts.allFits,
    hiddenCount > 0 && texts.hiddenCount(hiddenCount),
    staleCount > 0 && texts.staleCount(staleCount),
  ].filter((sentence) => sentence !== false)
  const announcement = status.join(' ')
  const [initialAnnouncement] = useState(announcement)
  const [changed, setChanged] = useState(false)
  if (!changed && announcement !== initialAnnouncement) setChanged(true)
  useIosAnnouncement(changed ? announcement : undefined)

  const available = width - insets.left - insets.right - 2 * SPACE.l - 2 * BORDER
  const whole = Math.min(available / PAGE.width, 1)
  // When enlarged, the text on the paper is the same size as the app text, with the system setting.
  const readable = (typography().body.fontSize * fontScale) / PAGE.fontSize.body
  const previewPage = <PreviewPage page={page} scale={enlarged ? readable : whole} />

  return (
    <View style={styles.group}>
      <AppText variant="section" header>
        {texts.title}
      </AppText>
      <View accessibilityLiveRegion="polite" style={styles.status}>
        {status.map((sentence) => (
          <AppText key={sentence}>{sentence}</AppText>
        ))}
      </View>
      <Button
        variant="secondary"
        icon={FileText}
        label={texts.showText}
        onPress={() => setShowText(true)}
      />
      <Button
        variant="text"
        icon={enlarged ? ZoomOut : ZoomIn}
        label={enlarged ? texts.reduce : texts.enlarge}
        onPress={() => setEnlarged(!enlarged)}
      />
      {enlarged && <AppText color="textSecondary">{texts.pageHint}</AppText>}
      <View
        style={[
          styles.frame,
          { alignSelf: enlarged ? 'stretch' : 'center', borderColor: colors.outline },
        ]}
      >
        {enlarged ? <ScrollView horizontal>{previewPage}</ScrollView> : previewPage}
      </View>
      <SharePdf page={page} />
      {showText && <FullText summary={summary} onClose={() => setShowText(false)} />}
    </View>
  )
}

const BORDER = 1

const styles = StyleSheet.create({
  group: { gap: SPACE.m },
  status: { gap: SPACE.s },
  frame: { borderWidth: BORDER },
})
