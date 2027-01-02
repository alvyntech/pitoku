import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { dateOf, isValidDate } from '@/domain/date'
import { isEntryType, hasContent } from '@/domain/draft'
import type { EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { CloseButton } from '@/features/navigation/CloseButton'
import { Screen } from '@/features/navigation/Screen'
import { useConfirmLeave } from '@/features/navigation/useConfirmLeave'
import { TypePicker } from './TypePicker'
import { EntryForm } from './EntryForm'
import { useDraft } from './useDraft'

/**
 * Choose the type, tell as much as you like and save. Coming from Today, the type and the date are
 * already set.
 */
export function NewEntryScreen() {
  const router = useRouter()
  const { entry: texts } = useTexts()
  const request = useLocalSearchParams<{ type?: string; date?: string }>()
  const [today] = useState(() => dateOf(new Date()))
  // The address can also come from a link, with anything written in it.
  const requestedType = isEntryType(request.type) ? request.type : null
  const requestedDate =
    request.date && isValidDate(request.date) && request.date < today ? request.date : today

  const { draft, ...actions } = useDraft(requestedType, requestedDate, today)
  const [replacing, setReplacing] = useState(false)
  const allowLeave = useConfirmLeave(draft !== null && hasContent(draft), actions.discard)

  const select = (type: EntryType) => {
    actions.selectType(type)
    setReplacing(false)
  }

  const startAnother = () =>
    Alert.alert(texts.discard.title, texts.discard.message, [
      { text: texts.discard.stay, style: 'cancel' },
      { text: texts.discard.leave, style: 'destructive', onPress: actions.startAnother },
    ])

  async function save() {
    const entry = await actions.save()
    if (!entry) return
    allowLeave()
    // Always goes back to Today, which confirms and offers Undo.
    router.dismissTo({ pathname: '/', params: { saved: entry.id } })
  }

  return (
    <Screen overTabs header={<CloseButton />} title={texts.title}>
      {actions.loadFailed && (
        <>
          <ErrorMessage text={texts.loadFailed} />
          <Button variant="secondary" label={texts.retry} onPress={actions.reload} />
        </>
      )}
      {!actions.loading && (draft === null || replacing) && (
        <TypePicker question={texts.selectType} onSelect={select} />
      )}
      {draft !== null && !replacing && (
        <>
          {actions.recovered && (
            <Card>
              <AppText>{texts.recovered}</AppText>
              <Button variant="text" label={texts.startAnother} onPress={startAnother} />
            </Card>
          )}
          <EntryForm
            draft={draft}
            today={today}
            problem={actions.problem}
            saving={actions.saving}
            onChange={actions.change}
            onChangeType={() => setReplacing(true)}
            onSave={() => void save()}
          />
        </>
      )}
    </Screen>
  )
}
