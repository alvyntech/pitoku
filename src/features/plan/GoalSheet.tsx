import { useState } from 'react'

import { TextField } from '@/design-system/TextField'
import type { GoalData } from '@/domain/plan'
import { useTexts } from '@/features/region/RegionProvider'
import { PlanSheet } from './PlanSheet'

type Props = {
  /** The goal to edit. Without it, the sheet creates one. */
  goal?: GoalData
  onSave: (data: GoalData) => Promise<void>
  onClose: () => void
}

/** Mount it only while it is open: the fields start from what is saved. */
export function GoalSheet({ goal, onSave, onClose }: Props) {
  const { goalForm: texts } = useTexts().plan
  const initial = { text: goal?.text ?? '', criterion: goal?.criterion ?? '' }
  const [text, setText] = useState(initial.text)
  const [criterion, setCriterion] = useState(initial.criterion)

  return (
    <PlanSheet
      title={goal ? texts.edit : texts.add}
      texts={texts}
      text={text}
      onChangeText={setText}
      changed={text.trim() !== initial.text.trim() || criterion.trim() !== initial.criterion.trim()}
      onSave={() => onSave({ text, criterion })}
      onClose={onClose}
    >
      <TextField
        label={texts.criterion}
        value={criterion}
        onChange={setCriterion}
        example={texts.criterionExample}
        help={texts.criterionHelp}
        multiline
      />
    </PlanSheet>
  )
}
