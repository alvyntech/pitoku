import { useRef, type ComponentRef, type ReactNode } from 'react'
import { StyleSheet, View, type TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { isValidHours, usesField, type Draft } from '@/domain/draft'
import { CHANNELS, ROLES } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { ChoiceField } from './ChoiceField'
import { SupportField } from './SupportField'
import { TypeImage } from './TypeImage'
import type { Problem } from './useDraft'

type Props = {
  draft: Draft
  today: IsoDate
  /** `replyBeforeChat` only happens when editing: a new entry does not have the reply day. */
  problem: Problem | 'replyBeforeChat' | null
  saving: boolean
  /** Without it, “Guardar no diário”. */
  saveText?: string
  /** Replaces “Aguardando resposta” when there is more to say than that. */
  reply?: ReactNode
  onChange: (changes: Partial<Draft>) => void
  onChangeType: () => void
  onSave: () => void
}

/** The fields that the type asks for, and only those. `FIELDS_BY_TYPE`, in the domain, decides. */
export function EntryForm({
  draft,
  today,
  problem,
  saving,
  saveText,
  reply,
  onChange,
  onChangeType,
  onSave,
}: Props) {
  const { entry: texts, today: dateTexts, dates, navigation } = useTexts()
  const hoursField = useRef<ComponentRef<typeof TextInput>>(null)
  const { type, date } = draft
  const hoursError = !isValidHours(draft.hoursOut)

  const messages = {
    hours: texts.checkHours,
    alreadySaved: dateTexts.alreadySaved,
    saveFailed: texts.saveFailed,
    replyBeforeChat: texts.edit.replyBeforeChat,
  }

  return (
    <>
      <View style={styles.type}>
        <TypeImage type={type} size={40} />
        <View style={styles.typeName}>
          <AppText variant="section" header>
            {texts.types[type].title}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {texts.types[type].when}
          </AppText>
        </View>
      </View>
      <Button variant="text" label={texts.changeType} onPress={onChangeType} />

      <View style={styles.group}>
        <AppText variant="label">{texts.date}</AppText>
        <DatePicker
          date={date}
          to={today}
          onChange={(next) => onChange({ date: next < today ? next : today })}
          label={dateTexts.selectedDate(dates.long(date, today))}
          hint={dateTexts.dateHint}
          title={dateTexts.dateTitle}
          confirmText={dateTexts.useDate}
          cancelText={dateTexts.cancel}
          closeText={navigation.close}
        />
        <AppText variant="caption" color="textSecondary">
          {texts.onlyDateRequired}
        </AppText>
      </View>

      {usesField(draft, 'hoursOut') && (
        <TextField
          ref={hoursField}
          label={texts.hoursOut}
          value={draft.hoursOut}
          onChange={(hoursOut) => onChange({ hoursOut })}
          example={texts.hoursExample}
          error={hoursError ? texts.invalidHours : undefined}
          keyboard={{ inputMode: 'decimal' }}
        />
      )}
      {usesField(draft, 'channel') && (
        <ChoiceField
          label={texts.channel}
          options={CHANNELS.map((value) => ({ value, label: texts.channels[value] }))}
          selected={draft.channel}
          onSelect={(channel) => onChange({ channel })}
        />
      )}
      {usesField(draft, 'supportId') && (
        <SupportField
          selected={draft.supportId}
          onSelect={(supportId) => onChange({ supportId })}
        />
      )}
      {usesField(draft, 'role') && (
        <ChoiceField
          label={type === 'stay_home' ? texts.whoAsked : texts.whoTookPart}
          options={ROLES.map((value) => ({ value, label: texts.roles[value] }))}
          selected={draft.role}
          onSelect={(role) => onChange({ role })}
        />
      )}
      <TextField
        label={texts.questions[type]}
        value={draft.note}
        onChange={(note) => onChange({ note })}
        example={texts.example}
        help={texts.namesReminder}
        multiline
      />
      {usesField(draft, 'waiting') &&
        (reply ?? (
          <OptionList
            multiple
            label={texts.reply}
            options={[{ value: 'waiting', label: texts.waiting }]}
            selectedValues={draft.waiting ? ['waiting'] : []}
            onSelect={(checked) => onChange({ waiting: checked.length > 0 })}
          />
        ))}

      {problem && <ErrorMessage text={messages[problem]} />}
      <Button
        label={saving ? texts.saving : (saveText ?? texts.save)}
        busy={saving}
        onPress={() => {
          if (usesField(draft, 'hoursOut') && hoursError) hoursField.current?.focus()
          onSave()
        }}
      />
    </>
  )
}

const styles = StyleSheet.create({
  type: { flexDirection: 'row', alignItems: 'center', gap: SPACE.m },
  typeName: { flex: 1, gap: SPACE.xs },
  group: { gap: SPACE.s },
})
