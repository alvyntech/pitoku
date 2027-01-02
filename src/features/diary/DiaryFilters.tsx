import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { SPACE } from '@/design-system/tokens'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import type { DiaryFilter } from './useDiary'

const ALL = ''

type Props = {
  filter: DiaryFilter
  onFilter: (change: Partial<DiaryFilter>) => void
  onClear: () => void
  /** Whether the sheet is open. The header also opens it. */
  choosingType: boolean
  onChooseType: (open: boolean) => void
}

/** Both filters apply together. The type opens in a sheet, so that the list stays close to the top. */
export function DiaryFilters({ filter, onFilter, onClear, choosingType, onChooseType }: Props) {
  const { diary, entry, navigation } = useTexts()
  const type = filter.type ? entry.types[filter.type].title : diary.allTypes

  return (
    <View style={styles.filters}>
      <OptionList
        multiple
        label={diary.filter}
        options={[{ value: 'waiting', label: entry.waiting }]}
        selectedValues={filter.waiting ? ['waiting'] : []}
        onSelect={(checked) => onFilter({ waiting: checked.length > 0 })}
      />
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={type}
        a11yLabel={`${type}. ${diary.type}`}
        onPress={() => onChooseType(true)}
      />
      {(filter.type || filter.waiting) && (
        <Button variant="text" label={diary.clear} onPress={onClear} />
      )}
      <Sheet
        visible={choosingType}
        title={diary.filter}
        closeText={navigation.close}
        onClose={() => onChooseType(false)}
      >
        <OptionList<EntryType | typeof ALL>
          label={diary.type}
          options={[
            { value: ALL, label: diary.allTypes },
            ...ENTRY_TYPES.map((value) => ({ value, label: entry.types[value].title })),
          ]}
          selected={filter.type ?? ALL}
          onSelect={(next) => {
            onChooseType(false)
            onFilter({ type: next === ALL ? null : next })
          }}
        />
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({ filters: { gap: SPACE.s } })
