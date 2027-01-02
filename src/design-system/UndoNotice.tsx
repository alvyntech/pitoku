import CircleCheck from 'lucide-react-native/icons/circle-check'
import X from 'lucide-react-native/icons/x'
import { Pressable, StyleSheet, View } from 'react-native'

import { IconButton } from './IconButton'
import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from './tokens'
import { useIosAnnouncement } from './useIosAnnouncement'
import { useColors } from './useColors'

type Props = {
  message: string
  undoText: string
  /** Without it, the notice only informs. */
  onUndo?: () => void
  closeText: string
  onClose: () => void
}

/**
 * Confirms what was done and allows undoing it. It does not go away by itself: people who need more time to
 * read do not lose the Desfazer button. Place it after the scrolling area, so that it does not cover the
 * content with large text.
 */
export function UndoNotice({ message, undoText, onUndo, closeText, onClose }: Props) {
  const colors = useColors()
  useIosAnnouncement(message)

  return (
    <View style={[styles.notice, { backgroundColor: colors.notice }]}>
      <View accessibilityLiveRegion="polite" style={styles.message}>
        <Icon glyph={CircleCheck} color="iconOnNotice" size={22} />
        <AppText variant="body" color="textOnNotice" style={styles.text}>
          {message}
        </AppText>
      </View>
      <View style={styles.actions}>
        {onUndo && (
          <Pressable
            accessibilityRole="button"
            onPress={onUndo}
            style={({ pressed }) => [
              styles.undo,
              pressed && { backgroundColor: colors.noticePressed },
            ]}
          >
            <AppText variant="label" color="accentOnNotice">
              {undoText}
            </AppText>
          </Pressable>
        )}
        <IconButton
          label={closeText}
          icon={X}
          onPress={onClose}
          color="accentOnNotice"
          pressedColor="noticePressed"
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: SPACE.s,
    paddingVertical: SPACE.xs,
    paddingLeft: SPACE.l,
    paddingRight: SPACE.xs,
    borderRadius: RADIUS.button,
  },
  message: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 160,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    paddingVertical: SPACE.s,
  },
  text: { flex: 1 },
  actions: { flexShrink: 1, flexDirection: 'row', alignItems: 'center' },
  undo: {
    flexShrink: 1,
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    justifyContent: 'center',
    paddingHorizontal: SPACE.m,
    borderRadius: RADIUS.button,
  },
})
