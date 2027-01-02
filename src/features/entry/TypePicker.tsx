import { AppText } from '@/design-system/AppText'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { EntryButtons } from './EntryButtons'

type Props = { question: string; onSelect: (type: EntryType) => void }

/** The six types in place of the form, with the explanation of each one for the screen reader. */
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
