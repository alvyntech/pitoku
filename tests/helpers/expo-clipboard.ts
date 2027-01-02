// Replaces expo-clipboard in the tests (see vitest.config.mts).
export const setStringAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
