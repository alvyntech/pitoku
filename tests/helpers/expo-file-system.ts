// Replaces expo-file-system in the tests (see vitest.config.mts). Every screen can reach the backup,
// so a test that opens the whole app does not have to mock anything.
// A test that uses real files does its own vi.mock.
const deviceOnly = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}

export const File = { pickFileAsync: deviceOnly }
export const Directory = { pickDirectoryAsync: deviceOnly }
export const Paths = {}
