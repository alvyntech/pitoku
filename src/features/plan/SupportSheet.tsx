import { useState } from 'react'

import { OptionList } from '@/design-system/OptionList'
import type { SupportData } from '@/domain/plan'
import { useTexts } from '@/features/region/RegionProvider'
import { PlanSheet } from './PlanSheet'

type Props = {
  /** O apoio a editar. Sem ele, a folha cria um e oferece exemplos. */
  support?: SupportData
  /** As frases que o plano já tem, com as arquivadas. Elas saem dos exemplos. */
  existing: readonly string[]
  onSave: (data: SupportData) => Promise<void>
  onClose: () => void
}

/** Monte só enquanto estiver aberta: o campo começa do que está guardado. */
export function SupportSheet({ support, existing, onSave, onClose }: Props) {
  const { supportForm: texts } = useTexts().plan
  const initial = support?.text ?? ''
  const [text, setText] = useState(initial)
  const examples = texts.examples.filter((example) => !existing.includes(example))
  // Somem quando a pessoa escreve a própria frase, para um toque não apagar o que ela escreveu.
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
