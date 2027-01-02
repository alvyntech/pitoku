// Troca o expo-clipboard nos testes (veja vitest.config.mts).
export const setStringAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
