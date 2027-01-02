export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** It can only ask for less motion than the device, never more. */
export const MOTIONS = ['system', 'reduced'] as const
export type Motion = (typeof MOTIONS)[number]

/** How the person prefers to see the app. It says nothing about the student or the diary. */
export type AppearancePreference = { theme: Theme; motion: Motion }

export const DEFAULT_APPEARANCE: AppearancePreference = { theme: 'system', motion: 'system' }

/** Keeps what it can from what was saved. Anything missing or unknown follows the device. */
export function parseAppearance(stored: unknown): AppearancePreference {
  const { theme, motion } = Object(stored) as Record<string, unknown>
  return {
    theme: THEMES.find((option) => option === theme) ?? DEFAULT_APPEARANCE.theme,
    motion: MOTIONS.find((option) => option === motion) ?? DEFAULT_APPEARANCE.motion,
  }
}
