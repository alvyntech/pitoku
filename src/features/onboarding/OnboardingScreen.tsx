import ClipboardList from 'lucide-react-native/icons/clipboard-list'
import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import Info from 'lucide-react-native/icons/info'
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole'
import { useRef, useState, type ComponentRef } from 'react'
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/design-system/Button'
import { Icon } from '@/design-system/Icon'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import type { ProfileData } from '@/domain/profile'
import { useRegion } from '@/features/region/RegionProvider'
import { NicknameField } from '@/features/profile/NicknameField'
import { GradeSheet } from '@/features/profile/GradeSheet'
import bird from '../../../assets/brand/bird.png'

type Props = {
  /** Saves the profile. If it rejects, the screen says so and keeps what was written. */
  onCreate: (data: ProfileData) => Promise<void>
  /** For people who already have a diary on another device. */
  onRestoreBackup: () => void
}

/** The first screen, and the only one: asks for the nickname and the school grade, and nothing else. */
export function OnboardingScreen({ onCreate, onRestoreBackup }: Props) {
  const colors = useColors()
  const { region, texts } = useRegion()
  const { onboarding } = texts
  const [nickname, setNickname] = useState('')
  const [grade, setGrade] = useState<number | null>(null)
  const [selectingGrade, setSelectingGrade] = useState(false)
  const [nicknameMissing, setNicknameMissing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle')
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const nicknameField = useRef<ComponentRef<typeof TextInput>>(null)
  const nicknameTop = useRef(0)
  const saving = status === 'saving'

  function selectGrade() {
    Keyboard.dismiss()
    setSelectingGrade(true)
  }

  function requestNickname() {
    setNicknameMissing(true)
    nicknameField.current?.focus()
    // Focus alone is not enough: on a field that already has it, it does nothing, and the error
    // stays out of sight.
    scroll.current?.scrollTo({ y: nicknameTop.current, animated: false })
  }

  async function openDiary() {
    if (nickname.trim() === '') return requestNickname()
    // Instead of an error, opens the list with what is missing.
    if (grade === null) return selectGrade()

    setStatus('saving')
    try {
      await onCreate({ nickname, grade, region: region.code })
    } catch {
      setStatus('failed')
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* On iPhone, the ScrollView itself makes room for the keyboard. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={styles.screen}
      >
        <ScrollView
          ref={scroll}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {/* Decoration: the screen reader starts at the title. */}
          <Image
            source={bird}
            accessible={false}
            importantForAccessibility="no"
            style={styles.image}
          />
          <AppText variant="title" header>
            {onboarding.title}
          </AppText>
          <AppText>{onboarding.description}</AppText>

          <View onLayout={({ nativeEvent }) => (nicknameTop.current = nativeEvent.layout.y)}>
            <NicknameField
              ref={nicknameField}
              value={nickname}
              onChange={(value) => {
                setNickname(value)
                setNicknameMissing(false)
              }}
              error={nicknameMissing ? onboarding.nicknameMissing : undefined}
            />
          </View>
          <Button
            variant="secondary"
            icon={GraduationCap}
            label={
              grade === null
                ? onboarding.selectGrade
                : onboarding.selectedGrade(region.grades[grade] ?? '')
            }
            onPress={selectGrade}
          />

          <View style={styles.notices}>
            {[
              { text: onboarding.notices.device, icon: LockKeyhole },
              { text: onboarding.notices.limits, icon: Info },
              { text: onboarding.notices.plan, icon: ClipboardList },
            ].map(({ text, icon }) => (
              <View key={text} style={styles.notice}>
                <Icon glyph={icon} color="accent" />
                <AppText variant="caption" color="textSecondary" style={styles.noticeText}>
                  {text}
                </AppText>
              </View>
            ))}
          </View>

          {status === 'failed' && <ErrorMessage text={onboarding.saveFailed} />}
          <Button
            label={saving ? onboarding.opening : onboarding.open}
            busy={saving}
            onPress={() => void openDiary()}
          />
          <Button
            variant="text"
            label={onboarding.restoreBackup}
            disabled={saving}
            onPress={onRestoreBackup}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <GradeSheet
        visible={selectingGrade}
        selected={grade}
        onClose={() => setSelectingGrade(false)}
        onSelect={(next) => {
          setGrade(next)
          setSelectingGrade(false)
        }}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACE.l, gap: SPACE.l },
  image: {
    width: '100%',
    maxWidth: 480,
    height: undefined,
    aspectRatio: 680 / 260,
    alignSelf: 'center',
    borderRadius: RADIUS.card,
  },
  notices: { gap: SPACE.m },
  notice: { flexDirection: 'row', gap: SPACE.m },
  noticeText: { flex: 1 },
})
