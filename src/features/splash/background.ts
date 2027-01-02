import { COLORS } from '@/design-system/tokens'

// The splash screen background, in app.json, uses these same values: that is what avoids a flash
// when entering the app. A test in tests/brand.test.ts checks it.
export const BACKGROUND = { light: COLORS.light.background, dark: COLORS.dark.background }
