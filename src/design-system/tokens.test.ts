import { describe, expect, it } from 'vitest'

import { contrast } from '../../tests/helpers/contrast'
import { ANDROID_SCALES, spToDp } from '../../tests/helpers/android-scale'
import { COLORS, PAPER, TYPOGRAPHY, MIN_TOUCH_SIZE, type Color } from './tokens'

// Every color that a component puts on each background, with the button released or pressed. The tests of the
// screens measure what is really drawn; this table also covers what no example shows.

// Text: 4.5:1 (WCAG 1.4.3).
const TEXTS: [Color, Color[]][] = [
  ['text', ['background', 'card', 'subtle', 'accentSubtle']],
  ['textSecondary', ['background', 'card', 'subtle', 'accentSubtle']],
  ['accent', ['background', 'card', 'subtle', 'accentSubtle']],
  ['textOnAction', ['action', 'actionPressed', 'actionDanger', 'actionDangerPressed']],
  ['positive', ['positiveSubtle', 'card']],
  ['waiting', ['waitingSubtle', 'card']],
  ['danger', ['background', 'card', 'subtle', 'accentSubtle']],
  ['textOnNotice', ['notice', 'noticePressed']],
  ['accentOnNotice', ['notice', 'noticePressed']],
]

// Controls and icons: 3:1 (WCAG 1.4.11).
const CONTROLS: [Color, Color[]][] = [
  ['outline', ['background', 'card', 'subtle', 'accentSubtle']],
  ['iconOnNotice', ['notice']],
  // The switch: the track against the row, and the white thumb against the track.
  ['toggle', ['card', 'accentSubtle']],
  ['textOnAction', ['toggle', 'outline']],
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
      expect(contrast(colors[foreground], colors[background])).toBeGreaterThanOrEqual(min)
    },
  )
})

it('the meeting page has contrast to spare for black and white printing', () => {
  expect(contrast(PAPER.text, PAPER.background)).toBeGreaterThanOrEqual(7)
  expect(contrast(PAPER.separator, PAPER.background)).toBeGreaterThanOrEqual(3)
})

it('measures contrast like WCAG', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})

it('the touch target covers 48 dp and 44 pt', () => {
  expect(MIN_TOUCH_SIZE).toBeGreaterThanOrEqual(48)
})

it('converts sp like Android 14', () => {
  expect(spToDp(20, 2)).toBe(34)
  expect(spToDp(26, 2)).toBeCloseTo(36.67, 2)
})

it('on iPhone, the text uses the system font with a 17 pt body, and only the brand keeps its own', () => {
  const { brand, ...others } = TYPOGRAPHY.ios
  expect(others.body.fontSize).toBe(17)
  expect(Object.values(others).filter(({ fontFamily }) => fontFamily)).toEqual([])
  expect(brand.fontFamily).toBe('Montserrat')
})

it('on Android, the text stays in Inter', () => {
  const { brand: _, ...others } = TYPOGRAPHY.android
  for (const { fontFamily } of Object.values(others)) expect(fontFamily).toBe('Inter')
})

// Natural height of Inter: ascent 1984 and descent 494, in 2048 units. Without lineHeight, it is the one used.
// San Francisco is lower, so this also covers the iPhone.
const INTER_LINE_HEIGHT = (1984 + 494) / 2048

describe.each(['ios', 'android'] as const)('on %s', (os) => {
  it.each(Object.entries(TYPOGRAPHY[os]))(
    'the line of the %s text fits the letters',
    (_name, text) => {
      const { fontSize, lineHeight } = text
      if (lineHeight === undefined) return
      expect(lineHeight / fontSize).toBeGreaterThanOrEqual(INTER_LINE_HEIGHT)
      // The iPhone scales both by the same amount.
      if (os === 'ios') return
      for (const scale of ANDROID_SCALES) {
        const ratio = spToDp(lineHeight, scale) / spToDp(fontSize, scale)
        expect(ratio, `font scale ${scale}`).toBeGreaterThanOrEqual(INTER_LINE_HEIGHT)
      }
    },
  )
})
