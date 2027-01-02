import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import Pencil from 'lucide-react-native/icons/pencil'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useRegion } from '@/features/region/RegionProvider'
import { GradeSheet } from './GradeSheet'
import { NicknameSheet } from './NicknameSheet'
import { useEditProfile, useProfile } from './ProfileGate'

/** The profile in Settings. The region is only displayed: v1 has one, and there is nothing to choose. */
export function ProfileCard() {
  const { region, texts } = useRegion()
  const { profile: labels } = texts.settings
  const { nickname, grade } = useProfile()
  const editProfile = useEditProfile()
  const [open, setOpen] = useState<'nickname' | 'grade' | null>(null)
  const [gradeFailed, setGradeFailed] = useState(false)

  const close = () => setOpen(null)

  async function changeGrade(next: number) {
    close()
    setGradeFailed(false)
    try {
      await editProfile({ grade: next })
    } catch {
      setGradeFailed(true)
    }
  }

  return (
    <Card>
      <AppText variant="section" header>
        {labels.section}
      </AppText>
      <AppText>{labels.nickname(nickname)}</AppText>
      <Button
        variant="secondary"
        icon={Pencil}
        label={labels.changeNickname}
        onPress={() => setOpen('nickname')}
      />
      <AppText>{labels.grade(region.grades[grade] ?? '')}</AppText>
      {gradeFailed && <ErrorMessage text={labels.saveGradeFailed} />}
      <Button
        variant="secondary"
        icon={GraduationCap}
        label={labels.changeGrade}
        onPress={() => setOpen('grade')}
      />
      <AppText>{labels.region(region.place)}</AppText>
      <AppText variant="caption" color="textSecondary">
        {labels.regionExplanation(region.place)}
      </AppText>

      {open === 'nickname' && <NicknameSheet onClose={close} />}
      <GradeSheet
        visible={open === 'grade'}
        selected={grade}
        onSelect={(next) => void changeGrade(next)}
        onClose={close}
      />
    </Card>
  )
}
