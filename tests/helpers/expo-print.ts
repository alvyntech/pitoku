// Troca o expo-print nos testes (veja vitest.config.mts). Quem gera um PDF no teste faz o próprio vi.mock.
export const printToFileAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
