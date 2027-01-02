import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { useTexts } from '@/features/region/RegionProvider'
import { useAskBeforeLeaving } from '@/features/navigation/useConfirmLeave'
import { NicknameField } from './NicknameField'
import { useEditProfile, useProfile } from './ProfileGate'

export function NicknameSheet({ onClose }: { onClose: () => void }) {
  const { settings, navigation } = useTexts()
  const labels = settings.profile
  const current = useProfile().nickname
  const editProfile = useEditProfile()
  const askBeforeLeaving = useAskBeforeLeaving()
  const [nickname, setNickname] = useState(current)
  const [missing, setMissing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle')
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const saving = status === 'saving'

  function close() {
    if (saving) return
    if (nickname.trim() === current) onClose()
    else askBeforeLeaving(onClose)
  }

  async function save() {
    if (nickname.trim() === '') {
      setMissing(true)
      field.current?.focus()
      return
    }
    setStatus('saving')
    try {
      await editProfile({ nickname })
    } catch {
      setStatus('failed')
      return
    }
    onClose()
  }

  return (
    <Sheet visible title={labels.changeNickname} closeText={navigation.close} onClose={close}>
      <NicknameField
        ref={field}
        value={nickname}
        onChange={(value) => {
          setNickname(value)
          setMissing(false)
        }}
        error={missing ? labels.nicknameMissing : undefined}
      />
      {status === 'failed' && <ErrorMessage text={labels.saveNicknameFailed} />}
      <Button
        label={saving ? labels.saving : labels.save}
        busy={saving}
        onPress={() => void save()}
      />
    </Sheet>
  )
}
