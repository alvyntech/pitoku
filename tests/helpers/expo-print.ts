// Troca o expo-print nos testes (veja vitest.config.mts). Quem gera um PDF no teste faz o próprio vi.mock.
export const printToFileAsync = (): never => {
  throw new Error('Só funciona no aparelho. Use vi.mock neste teste.')
}
