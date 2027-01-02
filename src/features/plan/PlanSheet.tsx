import { useRef, useState, type ComponentRef, type ReactNode } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { useTexts } from '@/features/region/RegionProvider'
import { useAskBeforeLeaving } from '@/features/navigation/useConfirmLeave'

type Props = {
  title: string
  texts: {
    text: string
    textExample: string
    textMissing: string
    save: string
    saving: string
    saveFailed: string
  }
  text: string
  onChangeText: (text: string) => void
  /** There is something written that has not been saved yet. */
  changed: boolean
  /** If it rejects, the sheet says so and keeps what was written. */
  onSave: () => Promise<void>
  onClose: () => void
  /** What comes between the phrase and the save button. */
  children?: ReactNode
}

/** The form of a goal or a support. Only the phrase is required. */
export function PlanSheet({
  title,
  texts,
  text,
  onChangeText,
  changed,
  onSave,
  onClose,
  children,
}: Props) {
  const { navigation } = useTexts()
  const askBeforeLeaving = useAskBeforeLeaving()
  const [triedWithoutText, setTriedWithoutText] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle')
  const textField = useRef<ComponentRef<typeof TextInput>>(null)
  const saving = status === 'saving'

  function close() {
    if (saving) return
    if (changed) askBeforeLeaving(onClose)
    else onClose()
  }

  async function save() {
    if (text.trim() === '') {
      setTriedWithoutText(true)
      textField.current?.focus()
      return
    }
    setStatus('saving')
    try {
      await onSave()
    } catch {
      setStatus('failed')
      return
    }
    onClose()
  }

  return (
    <Sheet visible title={title} closeText={navigation.close} onClose={close}>
      <TextField
        ref={textField}
        label={texts.text}
        value={text}
        onChange={(value) => {
          onChangeText(value)
          setTriedWithoutText(false)
        }}
        example={texts.textExample}
        error={triedWithoutText && text.trim() === '' ? texts.textMissing : undefined}
        multiline
      />
      {children}
      {status === 'failed' && <ErrorMessage text={texts.saveFailed} />}
      <Button
        label={saving ? texts.saving : texts.save}
        busy={saving}
        onPress={() => void save()}
      />
    </Sheet>
  )
}
