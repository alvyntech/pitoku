import { useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/**
 * Faz o VoiceOver ler a mensagem quando ela surge ou muda. O iOS ignora o accessibilityLiveRegion, que
 * cuida disso no Android: use os dois juntos. As mensagens entram em fila, para um erro não cortar o outro.
 */
export function useIosAnnouncement(message: string | undefined) {
  useEffect(() => {
    if (message && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true })
    }
  }, [message])
}
