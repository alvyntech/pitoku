// À parte de expo-arquivos.ts porque o vi.mock troca o arquivo, e não o nome do pacote.
export const openDatabaseAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
