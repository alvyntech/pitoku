export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** Só dá para pedir menos movimento que o aparelho, e nunca mais. */
export const MOTIONS = ['system', 'reduced'] as const
export type Motion = (typeof MOTIONS)[number]

/** Como a pessoa prefere ver o app. Não diz nada do estudante nem do diário. */
export type AppearancePreference = { theme: Theme; motion: Motion }

export const DEFAULT_APPEARANCE: AppearancePreference = { theme: 'system', motion: 'system' }

/** Aproveita o que der do que estava guardado. O que faltar ou não existir segue o aparelho. */
export function parseAppearance(stored: unknown): AppearancePreference {
  const { theme, motion } = Object(stored) as Record<string, unknown>
  return {
    theme: THEMES.find((option) => option === theme) ?? DEFAULT_APPEARANCE.theme,
    motion: MOTIONS.find((option) => option === motion) ?? DEFAULT_APPEARANCE.motion,
  }
}
