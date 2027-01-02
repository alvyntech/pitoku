import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path('./src'),
      // O React Native de verdade só roda no aparelho.
      'react-native': path('./tests/helpers/react-native.tsx'),
      '@react-native-community/datetimepicker': path('./tests/helpers/datetimepicker.ts'),
      'react-native-safe-area-context': path('./tests/helpers/react-native-safe-area-context.ts'),
      'expo-clipboard': path('./tests/helpers/expo-clipboard.ts'),
      'expo-file-system': path('./tests/helpers/expo-file-system.ts'),
      'expo-print': path('./tests/helpers/expo-print.ts'),
      'expo-sharing': path('./tests/helpers/expo-sharing.ts'),
      'expo-sqlite': path('./tests/helpers/expo-sqlite.ts'),
      // A mesma interface e o mesmo OpenSSL, sem o módulo nativo.
      'react-native-quick-crypto': 'node:crypto',
      'react-native-svg': path('./tests/helpers/react-native-svg.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    // Para os ícones também usarem o react-native-svg de teste.
    server: { deps: { inline: ['lucide-react-native'] } },
  },
})
