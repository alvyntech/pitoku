import { useState } from 'react'

import { Card } from '@/design-system/Card'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { MOTIONS, THEMES, type AppearancePreference } from '@/domain/appearance'
import { useTexts } from '@/features/region/RegionProvider'
import { useAppearance } from './AppearanceProvider'

/** Each press applies at once, with no save button. */
export function AppearanceCard() {
  const texts = useTexts().settings.appearance
  const { appearance, changeAppearance } = useAppearance()
  const [saved, setSaved] = useState(true)

  const change = (changes: Partial<AppearancePreference>) => setSaved(changeAppearance(changes))

  return (
    <Card>
      <AppText variant="section" header>
        {texts.section}
      </AppText>
      {!saved && <ErrorMessage text={texts.saveFailed} />}
      <OptionList
        label={texts.theme}
        options={THEMES.map((value) => ({ value, label: texts.themes[value] }))}
        selected={appearance.theme}
        onSelect={(theme) => change({ theme })}
      />
      <OptionList
        label={texts.motion}
        options={MOTIONS.map((value) => ({ value, ...texts.motions[value] }))}
        selected={appearance.motion}
        onSelect={(motion) => change({ motion })}
      />
      <AppText>{texts.textSize}</AppText>
      <AppText>{texts.noSoundOrNotices}</AppText>
    </Card>
  )
}
