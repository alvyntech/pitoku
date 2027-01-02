import { useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/**
 * Makes VoiceOver read the message when it appears or changes. iOS ignores accessibilityLiveRegion, which
 * handles this on Android: use both together. Messages are queued, so that one error does not cut off another.
 */
export function useIosAnnouncement(message: string | undefined) {
  useEffect(() => {
    if (message && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true })
    }
  }, [message])
}
