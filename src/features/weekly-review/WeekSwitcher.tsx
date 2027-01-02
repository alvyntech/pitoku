import ChevronLeft from 'lucide-react-native/icons/chevron-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useTexts } from '@/features/region/RegionProvider'

type Props = {
  /** The period of the week, already written out. */
  period: string
  isCurrent: boolean
  onBack: () => void
  onNext: () => void
  onBackToThisWeek: () => void
}

/** The week in view and the buttons to go to another one. Does not go past the current week. */
export function WeekSwitcher({ period, isCurrent, ...actions }: Props) {
  const { weeklyReview: texts } = useTexts()

  return (
    <View style={styles.switcher}>
      <View accessibilityLiveRegion="polite">
        <AppText variant="section" header>
          {period}
        </AppText>
        {isCurrent && <AppText color="textSecondary">{texts.thisWeek}</AppText>}
      </View>
      <View style={styles.buttons}>
        <Button
          variant="secondary"
          icon={ChevronLeft}
          label={texts.previousWeek}
          onPress={actions.onBack}
        />
        <Button
          variant="secondary"
          icon={ChevronRight}
          label={texts.nextWeek}
          disabled={isCurrent}
          onPress={actions.onNext}
        />
      </View>
      {!isCurrent && (
        <Button variant="text" label={texts.backToThisWeek} onPress={actions.onBackToThisWeek} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  switcher: { gap: SPACE.m },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
