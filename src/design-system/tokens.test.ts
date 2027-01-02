import { describe, expect, it } from 'vitest'

import { contraste } from '../../tests/helpers/contrast'
import { ESCALAS_ANDROID, spParaDp } from '../../tests/helpers/android-scale'
import { COLORS, PAPER, TYPOGRAPHY, MIN_TOUCH_SIZE, type Color } from './tokens'

// Texto: 4,5:1 (WCAG 1.4.3).
const TEXTS: [Color, Color[]][] = [
  ['text', ['background', 'card', 'subtle', 'accentSubtle']],
  ['textSecondary', ['background', 'card', 'subtle', 'accentSubtle']],
  ['accent', ['background', 'card', 'subtle', 'accentSubtle']],
  ['textOnAction', ['action', 'actionPressed', 'actionDanger', 'actionDangerPressed']],
  ['positive', ['positiveSubtle', 'card']],
  ['waiting', ['waitingSubtle', 'card']],
  ['danger', ['background', 'card', 'subtle']],
  ['textOnNotice', ['notice', 'noticePressed']],
  ['accentOnNotice', ['notice', 'noticePressed']],
]

// Controles e ícones: 3:1 (WCAG 1.4.11).
const CONTROLS: [Color, Color[]][] = [
  ['outline', ['background', 'card', 'subtle', 'accentSubtle']],
  ['iconOnNotice', ['notice']],
]

const pairs = (list: [Color, Color[]][], min: number) =>
  list.flatMap(([foreground, backgrounds]) =>
    backgrounds.map((background) => [foreground, background, min] as const),
  )

describe.each(['light', 'dark'] as const)('contrast in %s mode', (scheme) => {
  it.each([...pairs(TEXTS, 4.5), ...pairs(CONTROLS, 3)])(
    '%s on %s reaches %s:1',
    (foreground, background, min) => {
      const colors = COLORS[scheme]
      expect(contraste(colors[foreground], colors[background])).toBeGreaterThanOrEqual(min)
    },
  )
})

it('the meeting page has contrast to spare for black and white printing', () => {
  expect(contraste(PAPER.text, PAPER.background)).toBeGreaterThanOrEqual(7)
  expect(contraste(PAPER.separator, PAPER.background)).toBeGreaterThanOrEqual(3)
})

it('measures contrast like WCAG', () => {
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})

it('the touch target covers 48 dp and 44 pt', () => {
  expect(MIN_TOUCH_SIZE).toBeGreaterThanOrEqual(48)
})

it('converts sp like Android 14', () => {
  expect(spParaDp(20, 2)).toBe(34)
  expect(spParaDp(26, 2)).toBeCloseTo(36.67, 2)
})

// Altura natural da Inter: ascent 1984 e descent 494, em 2048 unidades. Sem lineHeight, é ela que vale.
const INTER_LINE_HEIGHT = (1984 + 494) / 2048

it.each(Object.entries(TYPOGRAPHY))(
  'the line of the %s text fits the letters at every scale',
  (_name, text) => {
    if (!('lineHeight' in text)) return
    const { fontSize, lineHeight } = text
    expect(lineHeight / fontSize).toBeGreaterThanOrEqual(INTER_LINE_HEIGHT)
    for (const scale of ESCALAS_ANDROID) {
      const ratio = spParaDp(lineHeight, scale) / spParaDp(fontSize, scale)
      expect(ratio, `letra em ${scale}`).toBeGreaterThanOrEqual(INTER_LINE_HEIGHT)
    }
  },
)
