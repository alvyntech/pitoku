import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { dateOf } from '@/domain/date'
import { editFromEntry, editChanged } from '@/domain/entry-edit'
import type { EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { CloseButton } from '@/features/navigation/CloseButton'
import { Screen } from '@/features/navigation/Screen'
import { useConfirmLeave } from '@/features/navigation/useConfirmLeave'
import { ReplyField } from './ReplyField'
import { TypePicker } from './TypePicker'
import { EntryForm } from './EntryForm'
import { useEditEntry } from './useEditEntry'

/** The same form as a new entry, already filled in. Saving keeps the previous version. */
export function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { entry: texts, diary } = useTexts()
  const [today] = useState(() => dateOf(new Date()))
  const [replacing, setReplacing] = useState(false)
  const { state, loadFailed, problem, saving, ...actions } = useEditEntry(id)
  const open = state?.original ? state : null
  const allowLeave = useConfirmLeave(
    open !== null && editChanged(editFromEntry(open.original), open.edit),
  )

  const select = (type: EntryType) => {
    actions.change({ type })
    setReplacing(false)
  }

  async function save() {
    const result = await actions.save()
    if (!result) return
    allowLeave()
    // The entry confirms that it changed. With no change, there is nothing to confirm.
    const edited = result === 'changed' ? 'yes' : undefined
    router.dismissTo({ pathname: '/entry/[id]', params: { id, edited } })
  }

  return (
    <Screen overTabs header={<CloseButton />} title={texts.edit.title}>
      {loadFailed && (
        <>
          <ErrorMessage text={texts.edit.loadFailed} />
          <Button variant="secondary" label={texts.retry} onPress={actions.reload} />
        </>
      )}
      {state?.original === null && <AppText>{diary.entry.missing}</AppText>}
      {open && replacing && <TypePicker question={texts.edit.type} onSelect={select} />}
      {open && !replacing && (
        <EntryForm
          draft={open.edit}
          today={today}
          problem={problem}
          saving={saving}
          saveText={texts.edit.save}
          reply={<ReplyField edit={open.edit} today={today} onChange={actions.change} />}
          onChange={actions.change}
          onChangeType={() => setReplacing(true)}
          onSave={() => void save()}
        />
      )}
    </Screen>
  )
}
