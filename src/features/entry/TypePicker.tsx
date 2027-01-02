import { AppText } from '@/design-system/AppText'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { EntryButtons } from './EntryButtons'

type Props = { question: string; onSelect: (type: EntryType) => void }

/** Os seis tipos no lugar do formulário, com a explicação de cada um para o leitor de tela. */
export function TypePicker({ question, onSelect }: Props) {
  const { entry: texts } = useTexts()

  return (
    <>
      <AppText>{question}</AppText>
      <EntryButtons
        onSelect={onSelect}
        hints={
          Object.fromEntries(ENTRY_TYPES.map((type) => [type, texts.types[type].when])) as Record<
            EntryType,
            string
          >
        }
      />
    </>
  )
}
