import { expect, it } from 'vitest'

import { parseAppearance, DEFAULT_APPEARANCE } from './appearance'

it('keeps what was selected, and nothing else', () => {
  const selected = { theme: 'dark', motion: 'reduced' }
  expect(parseAppearance({ ...selected, nickname: 'Léo' })).toEqual(selected)
})

it.each([null, undefined, 'dark', 3, [], {}, { theme: 'roxo', motion: true }])(
  'follows the device when the stored value is %j',
  (stored) => expect(parseAppearance(stored)).toEqual(DEFAULT_APPEARANCE),
)

it('an unknown value does not take down the other', () => {
  expect(parseAppearance({ theme: 'roxo', motion: 'reduced' })).toEqual({
    theme: 'system',
    motion: 'reduced',
  })
})
