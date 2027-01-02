import Clock3 from 'lucide-react-native/icons/clock-3'
import History from 'lucide-react-native/icons/history'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import type { IsoDate } from '@/domain/date'
import type { EntryVersion } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { EntryFacts } from './EntryFacts'

type Props = {
  versions: EntryVersion[]
  /** O texto do apoio, pelo id. */
  supportOf: (id: string | null) => string | null
  today: IsoDate
}

/** Como o registro estava antes de cada edição, da mais recente para a mais antiga. */
export function PreviousVersions({ versions, supportOf, today }: Props) {
  const { diary, entry, dates } = useTexts()
  const texts = diary.entry
  const [open, setOpen] = useState(false)

  if (versions.length === 0) return null

  return (
    <>
      <Button
        variant="text"
        icon={History}
        label={open ? texts.hideVersions : texts.showVersions(versions.length)}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <>
          <AppText variant="section" header>
            {texts.versions}
          </AppText>
          {versions.map(({ id, changedAt, data }) => (
            <Card key={id}>
              <AppText variant="label" header>
                {texts.until(dates.withTime(changedAt, today))}
              </AppText>
              <AppText>{entry.types[data.type].title}</AppText>
              <EntryFacts data={data} support={supportOf(data.supportId)} today={today} />
              {data.waiting && <Tag tone="waiting" icon={Clock3} text={entry.waiting} />}
            </Card>
          ))}
        </>
      )}
    </>
  )
}
