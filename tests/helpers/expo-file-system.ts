// Troca o expo-file-system nos testes (veja vitest.config.mts). A cópia
// está ao alcance de todas as telas, e assim um teste que abre o app inteiro não precisa simular nada.
// Quem usa arquivos de verdade no teste faz o próprio vi.mock.
const deviceOnly = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}

export const File = { pickFileAsync: deviceOnly }
export const Directory = { pickDirectoryAsync: deviceOnly }
export const Paths = {}
