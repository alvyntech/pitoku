// The font scale of Android 14 and later, which is not linear. Copied from FontScaleConverterFactory.java
// in AOSP. Between two scales the system interpolates, so checking the ones in the table is enough.
const SP = [8, 10, 12, 14, 18, 20, 24, 30, 100]
const DP = {
  1.05: [8.4, 10.5, 12.6, 14.8, 18.6, 20.6, 24.4, 30, 100],
  1.1: [8.8, 11, 13.2, 15.6, 19.2, 21.2, 24.8, 30, 100],
  1.15: [9.2, 11.5, 13.8, 16.4, 19.8, 21.8, 25.2, 30, 100],
  1.2: [9.6, 12, 14.4, 17.2, 20.4, 22.4, 25.6, 30, 100],
  1.3: [10.4, 13, 15.6, 18.8, 21.6, 23.6, 26.4, 30, 100],
  1.5: [12, 15, 18, 22, 24, 26, 28, 30, 100],
  1.8: [14.4, 18, 21.6, 24.4, 27.6, 30.8, 32.8, 34.8, 100],
  2: [16, 20, 24, 26, 30, 34, 36, 38, 100],
}

export type AndroidScale = keyof typeof DP
export const ANDROID_SCALES = Object.keys(DP).map(Number) as AndroidScale[]

/** How many dp Android gives to a value in sp, from 8 to 100. */
export function spToDp(sp: number, scale: AndroidScale) {
  const i = SP.findIndex((value) => value >= sp)
  if (i < 1) throw new Error(`Outside the table: ${sp}sp`)
  const [sp0, sp1, dp0, dp1] = [SP[i - 1]!, SP[i]!, DP[scale][i - 1]!, DP[scale][i]!]
  return dp0 + ((dp1 - dp0) * (sp - sp0)) / (sp1 - sp0)
}
