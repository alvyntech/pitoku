// Troca o expo-file-system e o expo-sqlite nos testes (veja vitest.config.mts). A cópia
// está ao alcance de todas as telas, e assim um teste que abre o app inteiro não precisa simular nada.
// Quem usa arquivos de verdade no teste faz o próprio vi.mock.
const soNoAparelho = (): never => {
  throw new Error('Só funciona no aparelho. Use vi.mock neste teste.')
}

export const File = { pickFileAsync: soNoAparelho }
export const Directory = { pickDirectoryAsync: soNoAparelho }
export const Paths = {}
export const openDatabaseAsync = soNoAparelho
