import { useState } from 'react'

import { OptionList } from '@/design-system/OptionList'
import type { SupportData } from '@/domain/plan'
import { useTexts } from '@/features/region/RegionProvider'
import { PlanSheet } from './PlanSheet'

type Props = {
  /** The support to edit. Without it, the sheet creates one and offers examples. */
  support?: SupportData
  /**
   * The phrases that the plan already has, including the archived ones. They are left out of the
   * examples.
   */
  existing: readonly string[]
  onSave: (data: SupportData) => Promise<void>
  onClose: () => void
}

/** Mount it only while it is open: the field starts from what is saved. */
export function SupportSheet({ support, existing, onSave, onClose }: Props) {
  const { supportForm: texts } = useTexts().plan
  const initial = support?.text ?? ''
  const [text, setText] = useState(initial)
  const examples = texts.examples.filter((example) => !existing.includes(example))
  // They go away when the person writes their own phrase, so that a press does not erase what they
  // wrote.
  const offered = !support && examples.length > 0 && (text.trim() === '' || examples.includes(text))

  return (
    <PlanSheet
      title={support ? texts.edit : texts.add}
      texts={texts}
      text={text}
      onChangeText={setText}
      changed={text.trim() !== initial.trim()}
      onSave={() => onSave({ text })}
      onClose={onClose}
    >
      {offered && (
        <OptionList
          label={texts.startFromExample}
          options={examples.map((example) => ({ value: example, label: example }))}
          selected={text}
          onSelect={setText}
        />
      )}
    </PlanSheet>
  )
}
