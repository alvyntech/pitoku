// Separate from expo-file-system.ts because vi.mock replaces the file, not the package name.
export const openDatabaseAsync = (): never => {
  throw new Error('Only works on the device. Use vi.mock in this test.')
}
