import { COLORS } from '@/design-system/tokens'

// O fundo da tela de abertura, em app.json, usa estes mesmos valores: é o que evita o clarão ao entrar
// no app. Um teste em tests/marca.test.ts confere.
export const BACKGROUND = { light: COLORS.light.background, dark: COLORS.dark.background }
