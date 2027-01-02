import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { Sheet } from '@/design-system/Sheet'
import { AppText } from '@/design-system/AppText'
import type { AdjustedItem } from '@/domain/summary-adjustments'
import { useTexts } from '@/features/region/RegionProvider'
import { useAskBeforeLeaving } from '@/features/navigation/useConfirmLeave'

type Props = { item: AdjustedItem; onUse: (text: string) => void; onClose: () => void }

/**
 * Changes how an item appears in the summary. It does not receive the entry, so it has no way to
 * change it.
 */
export function EditItemSheet({ item, onUse, onClose }: Props) {
  const { meeting, navigation } = useTexts()
  const askBeforeLeaving = useAskBeforeLeaving()
  const [text, setText] = useState(item.text)
  const [missing, setMissing] = useState(false)
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const texts = meeting.edit

  function applyText() {
    if (text.trim() === '') {
      setMissing(true)
      field.current?.focus()
      return
    }
    onUse(text)
    onClose()
  }

  return (
    <Sheet
      visible
      title={texts.title}
      closeText={navigation.close}
      onClose={() => (text === item.text ? onClose() : askBeforeLeaving(onClose))}
    >
      <TextField
        ref={field}
        multiline
        label={texts.text}
        value={text}
        onChange={(next) => {
          setText(next)
          setMissing(false)
        }}
        help={texts.help}
        error={missing ? texts.missing : undefined}
      />
      {item.question !== null && <AppText color="textSecondary">{item.question}</AppText>}
      <Button label={texts.use} onPress={applyText} />
    </Sheet>
  )
}
