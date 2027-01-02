// Replaces expo-print in the tests (see vitest.config.mts). A test that makes a PDF does its own vi.mock.
export const printToFileAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
