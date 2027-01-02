import { useState } from 'react'

import { Sheet } from '@/design-system/Sheet'
import type { ProfileData } from '@/domain/profile'
import { OnboardingScreen } from '@/features/onboarding/OnboardingScreen'
import { useTexts } from '@/features/region/RegionProvider'
import { RestoreBackup, useRestoredNotice } from './RestoreBackup'

type Props = {
  onCreate: (data: ProfileData) => Promise<void>
  onRestored: () => void
}

/**
 * The onboarding, with the path for people who changed devices. A sheet, because there are no
 * routes here.
 */
export function OnboardingWithBackup({ onCreate, onRestored }: Props) {
  const { backup, navigation } = useTexts()
  const [restoring, setRestoring] = useState(false)
  const notify = useRestoredNotice()

  return (
    <>
      <OnboardingScreen onCreate={onCreate} onRestoreBackup={() => setRestoring(true)} />
      <Sheet
        visible={restoring}
        title={backup.restore.title}
        closeText={navigation.close}
        onClose={() => setRestoring(false)}
      >
        <RestoreBackup
          onRestored={() => {
            onRestored()
            notify()
          }}
        />
      </Sheet>
    </>
  )
}
