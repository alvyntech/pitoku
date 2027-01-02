import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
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
}

/** Os dois filtros valem juntos. O tipo abre em uma folha, para a lista não ficar longe do topo. */
export function DiaryFilters({ filter, onFilter, onClear }: Props) {
  const { diary, entry, navigation } = useTexts()
  const [open, setOpen] = useState(false)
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
        onPress={() => setOpen(true)}
      />
      {(filter.type || filter.waiting) && (
        <Button variant="text" label={diary.clear} onPress={onClear} />
      )}
      <Sheet
        visible={open}
        title={diary.filter}
        closeText={navigation.close}
        onClose={() => setOpen(false)}
      >
        <OptionList<EntryType | typeof ALL>
          label={diary.type}
          options={[
            { value: ALL, label: diary.allTypes },
            ...ENTRY_TYPES.map((value) => ({ value, label: entry.types[value].title })),
          ]}
          selected={filter.type ?? ALL}
          onSelect={(next) => {
            setOpen(false)
            onFilter({ type: next === ALL ? null : next })
          }}
        />
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({ filters: { gap: SPACE.s } })
