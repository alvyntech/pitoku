import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const caminho = (arquivo: string) => fileURLToPath(new URL(arquivo, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': caminho('./src'),
      // O React Native de verdade só roda no aparelho.
      'react-native': caminho('./tests/apoio/react-native.tsx'),
      '@react-native-community/datetimepicker': caminho('./tests/apoio/datetimepicker.ts'),
      'react-native-safe-area-context': caminho('./tests/apoio/react-native-safe-area-context.ts'),
      'react-native-svg': caminho('./tests/apoio/react-native-svg.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    // Para os ícones também usarem o react-native-svg de teste.
    server: { deps: { inline: ['lucide-react-native'] } },
  },
})
