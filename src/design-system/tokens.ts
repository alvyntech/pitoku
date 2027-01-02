import { Platform, type TextStyle } from 'react-native'

// Colors, spacing, radii and text styles of the app. They come from docs/design/branding/README.md and the
// prototype.
// The tests next to this file check the WCAG 2.2 AA contrast of each pair in both modes.

const light = {
  background: '#f7f8fc',
  card: '#ffffff',
  subtle: '#f5f6fb',
  text: '#201c3e',
  textSecondary: '#62627d',
  /** Only separates and decorates. Where the border shows what is tappable, use `outline`. */
  separator: '#e6e6f0',
  /** Field border and option mark: 3:1 against the background, which `separator` does not reach. */
  outline: '#82819d',
  action: '#6237e9',
  actionPressed: '#5021d6',
  actionDanger: '#b22a3c',
  actionDangerPressed: '#96202f',
  textOnAction: '#ffffff',
  /** The track of a switch that is on. In dark mode, `action` does not reach 3:1 against the card. */
  toggle: '#6237e9',
  accent: '#5c32da',
  accentSubtle: '#f0ebff',
  positive: '#067258',
  positiveSubtle: '#e0f7ef',
  waiting: '#9c4b0c',
  waitingSubtle: '#fff2dc',
  danger: '#bb3342',
  notice: '#231e44',
  noticePressed: '#3a3363',
  textOnNotice: '#ffffff',
  accentOnNotice: '#e6dbff',
  iconOnNotice: '#62eed1',
  /** Covers the screen behind the bottom sheet. */
  veil: '#19133266',
}

/** The meeting sheet is paper printed in black and white: the same in both modes. */
export const PAPER = { background: '#ffffff', text: '#1a1a1a', separator: '#767676' }

export type Colors = typeof light
export type Color = keyof Colors

const dark: Colors = {
  ...light,
  background: '#131321',
  card: '#1e1e31',
  subtle: '#28283f',
  text: '#f4f3ff',
  textSecondary: '#b5b4cf',
  separator: '#34334c',
  outline: '#8988a8',
  toggle: '#8b6cff',
  accent: '#bfabff',
  accentSubtle: '#342958',
  positive: '#80ead2',
  positiveSubtle: '#153c36',
  waiting: '#ffc484',
  waitingSubtle: '#422e22',
  danger: '#ff94a2',
}

export const COLORS = { light, dark }

export const SPACE = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 }

export const RADIUS = { field: 12, button: 13, card: 24, sheet: 22, tag: 50 }

/** In dp on Android and pt on iOS. Covers the 48 dp and the 44 pt that the conventions ask for. */
export const MIN_TOUCH_SIZE = 48

export type TextVariant = 'brand' | 'title' | 'section' | 'body' | 'label' | 'caption' | 'tag'

type Typography = Record<
  TextVariant,
  Pick<TextStyle, 'fontFamily' | 'fontWeight' | 'lineHeight'> & { fontSize: number }
>

const brand = { fontFamily: 'Montserrat', fontWeight: '600', fontSize: 32 } as const

// Without a family, React Native uses the system font, San Francisco. The sizes are those of Title 1, Title 3,
// Body, Headline, Subheadline and Footnote at the default text size.
const ios: Typography = {
  brand,
  title: { fontWeight: '700', fontSize: 28, lineHeight: 34 },
  section: { fontWeight: '700', fontSize: 20, lineHeight: 25 },
  body: { fontWeight: '400', fontSize: 17, lineHeight: 22 },
  label: { fontWeight: '600', fontSize: 17, lineHeight: 22 },
  caption: { fontWeight: '400', fontSize: 15, lineHeight: 20 },
  tag: { fontWeight: '600', fontSize: 13, lineHeight: 18 },
}

// The available weights are the ones expo-font embeds, in app.json.
//
// With large text, Android 14 scales each value along a curve: the larger the number, the less it grows.
// The lineHeight, larger than the fontSize, falls behind and squeezes the lines. So titles and the tag use
// the natural height of the font, and the others have slack for the curve. The test next to this file checks it.
const android: Typography = {
  brand,
  title: { fontFamily: 'Inter', fontWeight: '700', fontSize: 28 },
  section: { fontFamily: 'Inter', fontWeight: '700', fontSize: 20 },
  body: { fontFamily: 'Inter', fontWeight: '400', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter', fontWeight: '600', fontSize: 15, lineHeight: 23 },
  caption: { fontFamily: 'Inter', fontWeight: '400', fontSize: 14, lineHeight: 22 },
  tag: { fontFamily: 'Inter', fontWeight: '600', fontSize: 13 },
}

export const TYPOGRAPHY = { ios, android }

/** The text styles of the system the app is running on. */
export const typography = () => TYPOGRAPHY[Platform.OS === 'ios' ? 'ios' : 'android']
