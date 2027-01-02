// Cores, espaços, raios e textos do app. Vêm de docs/design/branding/README.md e do protótipo.
// Os testes ao lado conferem o contraste WCAG 2.2 AA de cada par nos dois modos.

const light = {
  background: '#f7f8fc',
  card: '#ffffff',
  subtle: '#f5f6fb',
  text: '#201c3e',
  textSecondary: '#676782',
  /** Só separa e enfeita. Onde a borda mostra o que é tocável, use `outline`. */
  separator: '#e6e6f0',
  /** Borda de campo e marca de opção: 3:1 com o fundo, que a `separator` não alcança. */
  outline: '#82819d',
  action: '#6237e9',
  actionPressed: '#5021d6',
  actionDanger: '#b22a3c',
  actionDangerPressed: '#96202f',
  textOnAction: '#ffffff',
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
  /** Cobre a tela atrás da folha inferior. */
  veil: '#19133266',
}

/** A folha da reunião é papel impresso em preto e branco: igual nos dois modos. */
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

export const RADIUS = { field: 12, button: 13, card: 20, sheet: 22, tag: 50 }

/** Em dp no Android e pt no iOS. Cobre os 48 dp e os 44 pt pedidos nas convenções. */
export const MIN_TOUCH_SIZE = 48

// Os pesos disponíveis são os que o expo-font embute, em app.json.
//
// Com letra grande, o Android 14 aumenta cada valor por uma curva: quanto maior o número, menos ele
// cresce. O lineHeight, maior que o fontSize, fica para trás e aperta as linhas. Por isso títulos e
// etiqueta usam a altura natural da fonte, e os outros têm folga para a curva. O teste ao lado confere.
export const TYPOGRAPHY = {
  brand: { fontFamily: 'Montserrat', fontWeight: '600', fontSize: 32 },
  title: { fontFamily: 'Inter', fontWeight: '700', fontSize: 28 },
  section: { fontFamily: 'Inter', fontWeight: '700', fontSize: 20 },
  body: { fontFamily: 'Inter', fontWeight: '400', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter', fontWeight: '600', fontSize: 15, lineHeight: 23 },
  caption: { fontFamily: 'Inter', fontWeight: '400', fontSize: 14, lineHeight: 22 },
  tag: { fontFamily: 'Inter', fontWeight: '600', fontSize: 13 },
} as const

export type TextVariant = keyof typeof TYPOGRAPHY
