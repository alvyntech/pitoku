import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path('./src'),
      // The real React Native only runs on the device.
      'react-native': path('./tests/helpers/react-native.tsx'),
      '@react-native-community/datetimepicker': path('./tests/helpers/datetimepicker.ts'),
      'react-native-safe-area-context': path('./tests/helpers/react-native-safe-area-context.ts'),
      'expo-router/native-tabs': path('./tests/helpers/native-tabs.ts'),
      'expo-router/react-navigation': path('./tests/helpers/react-navigation.ts'),
      'expo-clipboard': path('./tests/helpers/expo-clipboard.ts'),
      'expo-file-system': path('./tests/helpers/expo-file-system.ts'),
      'expo-print': path('./tests/helpers/expo-print.ts'),
      'expo-sharing': path('./tests/helpers/expo-sharing.ts'),
      'expo-sqlite': path('./tests/helpers/expo-sqlite.ts'),
      // The same interface and the same OpenSSL, without the native module.
      'react-native-quick-crypto': 'node:crypto',
      'react-native-svg': path('./tests/helpers/react-native-svg.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    // So that the icons also use the test react-native-svg.
    server: { deps: { inline: ['lucide-react-native'] } },
  },
})
