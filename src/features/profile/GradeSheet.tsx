import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { useRegion } from '@/features/region/RegionProvider'

type Props = {
  visible: boolean
  /** The position in `grades`. */
  selected: number | null
  onSelect: (grade: number) => void
  onClose: () => void
}

/** The school grades of the region. One press chooses. */
export function GradeSheet({ visible, selected, onSelect, onClose }: Props) {
  const { region, texts } = useRegion()
  const { onboarding, navigation } = texts

  return (
    <Sheet
      visible={visible}
      title={onboarding.grade}
      closeText={navigation.close}
      onClose={onClose}
    >
      <OptionList
        label={onboarding.gradeQuestion}
        options={region.grades.map((grade, index) => ({
          value: String(index),
          label: grade,
        }))}
        selected={selected === null ? null : String(selected)}
        onSelect={(value) => onSelect(Number(value))}
      />
    </Sheet>
  )
}
