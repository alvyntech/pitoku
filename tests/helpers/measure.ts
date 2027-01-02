// Computes the layout with Yoga, the same engine as React Native, and the letter widths of the app font.
// Shows whether something fits a screen size. Does not replace a device: the line breaks of the system
// may differ a little.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { TestInstance } from 'test-renderer'
import Yoga, {
  Align,
  Edge,
  FlexDirection,
  Gutter,
  Justify,
  MeasureMode,
  PositionType,
  Wrap,
  type Node,
} from 'yoga-layout'

import { insets } from './react-native-safe-area-context'
import { Platform } from './react-native'
import { styleOf, textOf } from './render'

const FONTS: Record<string, string> = {
  'Inter 400': 'inter/400Regular/Inter_400Regular.ttf',
  'Inter 600': 'inter/600SemiBold/Inter_600SemiBold.ttf',
  'Inter 700': 'inter/700Bold/Inter_700Bold.ttf',
  'Montserrat 600': 'montserrat/600SemiBold/Montserrat_600SemiBold.ttf',
}

/** Reads from the font file the natural line height and the width of each letter, at size 1. */
function openFont(path: string) {
  const data = readFileSync(
    fileURLToPath(new URL(`../../node_modules/@expo-google-fonts/${path}`, import.meta.url)),
  )
  const table = (name: string) => {
    for (let i = 0; i < data.readUInt16BE(4); i++) {
      const tableRecord = 12 + i * 16
      if (data.toString('latin1', tableRecord, tableRecord + 4) === name)
        return data.readUInt32BE(tableRecord + 8)
    }
    throw new Error(`${path} has no table ${name}`)
  }
  const [hhea, hmtx, cmap] = [table('hhea'), table('hmtx'), table('cmap')]
  const units = data.readUInt16BE(table('head') + 18)
  const metrics = data.readUInt16BE(hhea + 34)

  // Format 4: covers every letter in Portuguese.
  let letters = -1
  for (let i = 0; i < data.readUInt16BE(cmap + 2); i++) {
    const start = cmap + data.readUInt32BE(cmap + 4 + i * 8 + 4)
    if (data.readUInt16BE(start) === 4) letters = start
  }
  if (letters < 0) throw new Error(`${path} has no cmap in format 4`)
  const double = data.readUInt16BE(letters + 6)

  const glyphIndex = (code: number) => {
    for (let i = 0; i < double; i += 2) {
      const end = letters + 14 + i
      if (data.readUInt16BE(end) < code) continue
      const start = end + double + 2
      const first = data.readUInt16BE(start)
      if (first > code) return 0
      const sum = data.readUInt16BE(start + double)
      const offset = start + 2 * double
      const delta = data.readUInt16BE(offset)
      if (delta === 0) return (code + sum) & 0xffff
      const found = data.readUInt16BE(offset + delta + 2 * (code - first))
      return found && (found + sum) & 0xffff
    }
    return 0
  }

  return {
    line:
      (data.readInt16BE(hhea + 4) - data.readInt16BE(hhea + 6) + data.readInt16BE(hhea + 8)) /
      units,
    width: (text: string) =>
      [...text].reduce((sum, letter) => {
        const index = Math.min(glyphIndex(letter.codePointAt(0)!), metrics - 1)
        return sum + data.readUInt16BE(hmtx + index * 4) / units
      }, 0),
  }
}

// Read on import: inside the first test that measures, a busy disk would count toward its time.
const openFonts = new Map(
  Object.entries(FONTS).map(([name, path]) => [name, openFont(path)] as const),
)
function font(name: string) {
  const found = openFonts.get(name)
  if (!found) throw new Error(`Font without a file: ${name}`)
  return found
}

/** The width of this text on a single line, at size 1. The name looks like “Inter 400”. */
export const widthInFont = (name: string, text: string) => font(name).width(text)

/**
 * San Francisco, the iPhone font, cannot be in the repository. Inter takes its place. We assume
 * that it is a little wider, and that what fits here also fits there: only a device can confirm it.
 */
function fontOf(node: TestInstance) {
  const { fontFamily = 'Inter', fontWeight } = styleOf(node)
  return font(`${fontFamily as string} ${fontWeight as string}`)
}

/** The width of this text on a single line, with the font and the size of the element. */
export function widthOf(text: string, node: TestInstance, fontScale = 1) {
  const { fontSize } = styleOf(node)
  return fontOf(node).width(text) * (fontSize as number) * fontScale
}

function measureText(node: TestInstance, fontScale: number) {
  const { fontSize, lineHeight } = styleOf(node) as {
    fontSize: number
    lineHeight?: number
  }
  const { line, width } = fontOf(node)
  const size = fontSize * fontScale
  const words = textOf(node)
    .split(' ')
    .map((word) => width(word) * size)
  const space = width(' ') * size
  const scaledLineHeight = lineHeight ? lineHeight * fontScale : line * size

  return (available: number, mode: MeasureMode) => {
    const limit = mode === MeasureMode.Undefined ? Infinity : available
    const lines = [0]
    for (const word of words) {
      const current = lines.at(-1)!
      const joined = current === 0 ? word : current + space + word
      if (current > 0 && joined > limit) lines.push(word)
      else lines[lines.length - 1] = joined
      // A word longer than the line is split into as many lines as needed.
      for (let rest = lines.at(-1)!; rest > limit && limit > 0; rest -= limit) {
        lines[lines.length - 1] = limit
        lines.push(rest - limit)
      }
    }
    const largest = Math.min(Math.max(...lines), limit)
    return {
      width: mode === MeasureMode.Exactly ? available : Math.ceil(largest * 100) / 100,
      height: lines.length * scaledLineHeight,
    }
  }
}

const ALIGN = {
  auto: Align.Auto,
  'flex-start': Align.FlexStart,
  center: Align.Center,
  'flex-end': Align.FlexEnd,
  stretch: Align.Stretch,
}
const JUSTIFY = {
  'flex-start': Justify.FlexStart,
  center: Justify.Center,
  'flex-end': Justify.FlexEnd,
  'space-between': Justify.SpaceBetween,
}

type Apply = (node: Node, value: never) => void
const APPLY: Record<string, Apply> = {
  flexDirection: (n, v: 'row' | 'column') =>
    n.setFlexDirection(v === 'row' ? FlexDirection.Row : FlexDirection.Column),
  flexWrap: (n, v: 'wrap') => n.setFlexWrap(v === 'wrap' ? Wrap.Wrap : Wrap.NoWrap),
  flex: (n, v: number) => n.setFlex(v),
  flexGrow: (n, v: number) => n.setFlexGrow(v),
  flexShrink: (n, v: number) => n.setFlexShrink(v),
  flexBasis: (n, v: number) => n.setFlexBasis(v),
  alignItems: (n, v: keyof typeof ALIGN) => n.setAlignItems(ALIGN[v]),
  alignSelf: (n, v: keyof typeof ALIGN) => n.setAlignSelf(ALIGN[v]),
  justifyContent: (n, v: keyof typeof JUSTIFY) => n.setJustifyContent(JUSTIFY[v]),
  gap: (n, v: number) => n.setGap(Gutter.All, v),
  columnGap: (n, v: number) => n.setGap(Gutter.Column, v),
  padding: (n, v: number) => n.setPadding(Edge.All, v),
  paddingVertical: (n, v: number) => n.setPadding(Edge.Vertical, v),
  paddingHorizontal: (n, v: number) => n.setPadding(Edge.Horizontal, v),
  paddingTop: (n, v: number) => n.setPadding(Edge.Top, v),
  paddingBottom: (n, v: number) => n.setPadding(Edge.Bottom, v),
  paddingLeft: (n, v: number) => n.setPadding(Edge.Left, v),
  paddingRight: (n, v: number) => n.setPadding(Edge.Right, v),
  marginTop: (n, v: number) => n.setMargin(Edge.Top, v),
  marginBottom: (n, v: number) => n.setMargin(Edge.Bottom, v),
  borderWidth: (n, v: number) => n.setBorder(Edge.All, v),
  borderTopWidth: (n, v: number) => n.setBorder(Edge.Top, v),
  width: (n, v: number) => n.setWidth(v),
  height: (n, v: number) => n.setHeight(v),
  minWidth: (n, v: number) => n.setMinWidth(v),
  minHeight: (n, v: number) => n.setMinHeight(v),
  maxHeight: (n, v: number) => n.setMaxHeight(v),
  maxWidth: (n, v: number) => n.setMaxWidth(v),
  aspectRatio: (n, v: number) => n.setAspectRatio(v),
  position: (n, v: string) =>
    n.setPositionType(v === 'absolute' ? PositionType.Absolute : PositionType.Relative),
  left: (n, v: number) => n.setPosition(Edge.Left, v),
  right: (n, v: number) => n.setPosition(Edge.Right, v),
  top: (n, v: number) => n.setPosition(Edge.Top, v),
  bottom: (n, v: number) => n.setPosition(Edge.Bottom, v),
}
// These change neither the size nor the position of anything.
const NO_EFFECT =
  /^(color|backgroundColor|border\w*(Color|Radius)|overflow|textAlign(Vertical)?|font\w+|lineHeight)$/

function apply(node: Node, style: Record<string, unknown>) {
  for (const [name, value] of Object.entries(style)) {
    if (value === undefined || NO_EFFECT.test(name)) continue
    // A style that the calculation ignored would give a wrong result without warning.
    if (!APPLY[name]) throw new Error(`measure.ts does not know this style yet: ${name}`)
    APPLY[name](node, value as never)
  }
}

export type Box = { top: number; bottom: number; left: number; right: number }

/** The rectangle of each element on a screen of this size, scrolled to the top. */
export function measure(
  root: TestInstance,
  { width, height, fontScale = 1 }: { width: number; height: number; fontScale?: number },
) {
  const nodes = new Map<TestInstance, Node>()

  const build = (instance: TestInstance): Node => {
    const node = Yoga.Node.create()
    nodes.set(instance, node)
    if (instance.type === 'Svg') {
      apply(node, { width: instance.props.width, height: instance.props.height })
      return node
    }
    // The system draws the header. On iPhone, this is the large title before scrolling. Lying down, there is none.
    if (instance.type === 'Header') {
      const bar = Platform.OS === 'ios' && width < height ? 106 : 56
      apply(node, { height: insets.top + bar })
      return node
    }
    if (instance.type === 'Toolbar')
      apply(node, {
        position: 'absolute',
        top: insets.top,
        [instance.props.placement as string]: 0,
        flexDirection: 'row',
      })
    // The system draws it. This is the largest size, on iOS 26.
    if (instance.type === 'Switch') apply(node, { width: 63, height: 28 })
    const style = styleOf(instance)
    if (instance.type === 'Text') {
      apply(node, style)
      node.setMeasureFunc(measureText(instance, fontScale))
      return node
    }
    // The base style of ScrollView in React Native, which is also the one of the list.
    if (instance.type === 'ScrollView' || instance.type === 'SectionList')
      apply(node, { flexGrow: 1, flexShrink: 1 })
    if (instance.type === 'SafeAreaView') {
      const edges = (instance.props.edges ?? [
        'top',
        'right',
        'bottom',
        'left',
      ]) as (keyof typeof insets)[]
      const sides = { top: Edge.Top, right: Edge.Right, bottom: Edge.Bottom, left: Edge.Left }
      for (const edge of edges) node.setPadding(sides[edge], insets[edge])
    }
    apply(node, style)
    instance.children
      .filter((child) => typeof child !== 'string')
      .filter(({ type }) => type !== 'Modal')
      .forEach((child, i) => node.insertChild(build(child), i))
    return node
  }

  const screen = build(root)
  screen.setWidth(width)
  screen.setHeight(height)
  screen.calculateLayout(width, height)

  const boxes = new Map<TestInstance, Box>()
  const walk = (instance: TestInstance, x: number, y: number) => {
    const node = nodes.get(instance)
    if (!node) return
    const { left, top, width, height } = node.getComputedLayout()
    const box = {
      left: x + left,
      top: y + top,
      right: x + left + width,
      bottom: y + top + height,
    }
    boxes.set(instance, box)
    for (const child of instance.children)
      if (typeof child !== 'string') walk(child, box.left, box.top)
  }
  walk(root, 0, 0)
  screen.freeRecursive()

  return (instance: TestInstance): Box => {
    const box = boxes.get(instance)
    if (!box) throw new Error('The element is not in the measured screen')
    return box
  }
}
