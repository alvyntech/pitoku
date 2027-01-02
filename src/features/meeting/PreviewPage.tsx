import { StyleSheet, Text, View } from 'react-native'

import { PAPER } from '@/design-system/tokens'
import {
  PAGE,
  BULLET,
  type PageItem,
  type SummaryPage,
  type PageSection,
} from '@/domain/summary-page'

const USABLE_WIDTH = PAGE.width - 2 * PAGE.margin

type Props = {
  page: SummaryPage
  /** How many screen points one paper point is worth. */
  scale: number
}

const join = (lines: readonly (string | null)[]) => lines.filter(Boolean).join(' ')
/** A pause between one item and the next, without repeating the family’s punctuation. */
const withPeriod = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`)
const spokenText = ({ title, items, empty, more }: PageSection) =>
  join([
    `${title}.`,
    ...empty,
    ...items.map(({ lines, question }) => withPeriod(join([...lines, ...question]))),
    more,
  ])

/**
 * The A4 page from `paginateSummary`, at the given size. It is a drawing of the paper: the lines
 * come ready and do not wrap again. That is why the text does not follow the system size here,
 * unlike the rest of the app. Anyone who needs larger text enlarges the whole page or reads the
 * full text.
 *
 * The screen reader reads the header, each section and the footer at once, not line by line.
 */
export function PreviewPage({ page, scale }: Props) {
  const line = (text: string, size: number, height: number, strong = false) => (
    <Text
      allowFontScaling={false}
      style={{
        fontFamily: 'Inter',
        fontWeight: strong ? '700' : '400',
        fontSize: size * scale,
        lineHeight: height * scale,
        color: PAPER.text,
        // Wider than the page: rounding on the device must not wrap the line.
        width: 2 * PAGE.width * scale,
      }}
    >
      {text}
    </Text>
  )
  const indented = (text: string, key: string, bullet = '') => (
    <View key={key} style={[styles.indented, { height: PAGE.line * scale }]}>
      <View style={{ width: PAGE.indent * scale }}>
        {bullet !== '' && line(bullet, PAGE.fontSize.body, PAGE.line)}
      </View>
      {line(text, PAGE.fontSize.body, PAGE.line)}
    </View>
  )
  const item = ({ id, lines, question }: PageItem) => [
    ...lines.map((text, i) => indented(text, `${id} ${i}`, i === 0 ? BULLET : '')),
    ...question.map((text, i) => indented(text, `${id} question ${i}`)),
  ]

  return (
    <View
      style={[
        styles.page,
        {
          width: PAGE.width * scale,
          height: PAGE.height * scale,
          padding: PAGE.margin * scale,
        },
      ]}
    >
      <View
        accessible
        accessibilityLabel={join([`${page.title}.`, ...page.subtitle])}
        style={{ height: PAGE.header * scale }}
      >
        {line(page.title, PAGE.fontSize.title, PAGE.titleLine, true)}
        {page.subtitle.map((text, i) => (
          <View key={i}>{line(text, PAGE.fontSize.subtitle, PAGE.line)}</View>
        ))}
      </View>

      {page.sections.map((section) => (
        <View
          key={section.id}
          accessible
          accessibilityLabel={spokenText(section)}
          style={{ paddingBottom: PAGE.sectionGap * scale }}
        >
          <View style={{ height: PAGE.sectionTitle * scale }}>
            {line(section.title, PAGE.fontSize.section, PAGE.sectionLine, true)}
          </View>
          {section.empty.map((text, i) => indented(text, `empty ${i}`))}
          {section.items.map(item)}
          {section.more && indented(section.more, 'more')}
        </View>
      ))}

      <View style={styles.spare} />
      <View
        accessible
        accessibilityLabel={join([page.notice, page.signature])}
        style={[styles.footer, { height: PAGE.footer * scale }]}
      >
        <View
          style={{ height: 1, width: USABLE_WIDTH * scale, backgroundColor: PAPER.separator }}
        />
        <View>
          {page.notice && line(page.notice, PAGE.fontSize.footer, PAGE.line)}
          {line(page.signature, PAGE.fontSize.footer, PAGE.line)}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { backgroundColor: PAPER.background, overflow: 'hidden' },
  indented: { flexDirection: 'row' },
  spare: { flex: 1 },
  footer: { justifyContent: 'space-between' },
})
