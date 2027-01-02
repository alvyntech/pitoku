// Troca o expo-clipboard nos testes (veja vitest.config.mts).
export const setStringAsync = (): never => {
  throw new Error('Só funciona no aparelho. Use vi.mock neste teste.')
}
