import Archive from 'lucide-react-native/icons/archive'
import ArchiveRestore from 'lucide-react-native/icons/archive-restore'
import Pencil from 'lucide-react-native/icons/pencil'
import Plus from 'lucide-react-native/icons/plus'
import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { Attempt } from './usePlanNotices'

/** What each section receives from the screen. */
export type SectionNotices = {
  attempt: Attempt
  /** Called when the sheet saves: it shows its own failure and does not go through `attempt`. */
  clearFailure: () => void
}

type Texts = {
  title: string
  introduction: string
  loadFailed: string
  retry: string
  retryA11yLabel: string
  add: string
  edit: string
  editA11yLabel: (item: string) => string
  archive: string
  archiveA11yLabel: (item: string) => string
  archiveHint: string
  archiveNotice: string
  showArchived: (n: number) => string
  hideArchived: string
  unarchive: string
  unarchiveA11yLabel: (item: string) => string
}

type Props<Item, Data> = SectionNotices & {
  texts: Texts
  list: {
    /** Null while reading. */
    items: Item[] | 'failure' | null
    reload: () => void
    create: (data: Data) => Promise<void>
    edit: (id: string, data: Data) => Promise<void>
    archive: (id: string, archived?: boolean) => Promise<void>
  }
  isArchived: (item: Item) => boolean
  /** What the card shows besides the phrase. */
  details?: (item: Item) => ReactNode
  /** The sheet to create or, when an item is given, to edit. */
  sheet: (props: {
    item?: Item
    onSave: (data: Data) => Promise<void>
    onClose: () => void
  }) => ReactNode
}

/** A list in the plan, with create, edit, archive and restore. Used by the goals and the supports. */
export function PlanSection<Item extends { id: string; text: string }, Data>({
  texts,
  list,
  isArchived,
  details,
  sheet,
  attempt,
  clearFailure,
}: Props<Item, Data>) {
  const { items, reload, create, edit, archive } = list
  const [open, setOpen] = useState<Item | 'new' | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  if (items === null) return null

  if (items === 'failure') {
    return (
      <View style={styles.section}>
        <AppText variant="section" header>
          {texts.title}
        </AppText>
        <ErrorMessage text={texts.loadFailed} />
        <Button
          variant="secondary"
          label={texts.retry}
          a11yLabel={texts.retryA11yLabel}
          onPress={reload}
        />
      </View>
    )
  }

  const active = items.filter((item) => !isArchived(item))
  const archived = items.filter(isArchived)

  const card = (item: Item, actions: ReactNode) => (
    <Card key={item.id}>
      <AppText variant="label">{item.text}</AppText>
      {details?.(item)}
      <View style={styles.actions}>{actions}</View>
    </Card>
  )

  return (
    <View style={styles.section}>
      <AppText variant="section" header>
        {texts.title}
      </AppText>
      <AppText color="textSecondary">{texts.introduction}</AppText>

      {active.map((item) =>
        card(
          item,
          <>
            <Button
              variant="text"
              icon={Pencil}
              label={texts.edit}
              a11yLabel={texts.editA11yLabel(item.text)}
              onPress={() => setOpen(item)}
            />
            <Button
              variant="text"
              icon={Archive}
              label={texts.archive}
              a11yLabel={texts.archiveA11yLabel(item.text)}
              hint={texts.archiveHint}
              onPress={() =>
                void attempt(() => archive(item.id), {
                  message: texts.archiveNotice,
                  undo: () => archive(item.id, false),
                })
              }
            />
          </>,
        ),
      )}
      <Button variant="secondary" icon={Plus} label={texts.add} onPress={() => setOpen('new')} />

      {archived.length > 0 && (
        <Button
          variant="text"
          label={showArchived ? texts.hideArchived : texts.showArchived(archived.length)}
          onPress={() => setShowArchived(!showArchived)}
        />
      )}
      {showArchived &&
        archived.map((item) =>
          card(
            item,
            <Button
              variant="text"
              icon={ArchiveRestore}
              label={texts.unarchive}
              a11yLabel={texts.unarchiveA11yLabel(item.text)}
              onPress={() => void attempt(() => archive(item.id, false))}
            />,
          ),
        )}

      {open !== null &&
        sheet({
          item: open === 'new' ? undefined : open,
          onSave: async (data) => {
            await (open === 'new' ? create(data) : edit(open.id, data))
            clearFailure()
          },
          onClose: () => setOpen(null),
        })}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: SPACE.l },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
