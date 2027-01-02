import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const caminho = (arquivo: string) => fileURLToPath(new URL(arquivo, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': caminho('./src'),
      // O React Native de verdade só roda no aparelho.
      'react-native': caminho('./tests/helpers/react-native.tsx'),
      '@react-native-community/datetimepicker': caminho('./tests/helpers/datetimepicker.ts'),
      'react-native-safe-area-context': caminho(
        './tests/helpers/react-native-safe-area-context.ts',
      ),
      'expo-clipboard': caminho('./tests/helpers/expo-clipboard.ts'),
      'expo-file-system': caminho('./tests/helpers/expo-file-system.ts'),
      'expo-print': caminho('./tests/helpers/expo-print.ts'),
      'expo-sharing': caminho('./tests/helpers/expo-sharing.ts'),
      'expo-sqlite': caminho('./tests/helpers/expo-sqlite.ts'),
      // A mesma interface e o mesmo OpenSSL, sem o módulo nativo.
      'react-native-quick-crypto': 'node:crypto',
      'react-native-svg': caminho('./tests/helpers/react-native-svg.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    // Para os ícones também usarem o react-native-svg de teste.
    server: { deps: { inline: ['lucide-react-native'] } },
  },
})
