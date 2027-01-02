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
  /** Quantos pontos da tela valem um ponto do papel. */
  scale: number
}

const join = (lines: readonly (string | null)[]) => lines.filter(Boolean).join(' ')
/** Uma pausa entre um item e o seguinte, sem repetir a pontuação da família. */
const withPeriod = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`)
const spokenText = ({ title, items, empty, more }: PageSection) =>
  join([
    `${title}.`,
    ...empty,
    ...items.map(({ lines, question }) => withPeriod(join([...lines, ...question]))),
    more,
  ])

/**
 * A folha A4 de `paginateSummary`, no tamanho pedido. É um desenho do papel: as linhas já vêm prontas e
 * não quebram de novo. Por isso a letra não segue o tamanho do sistema aqui, ao contrário do resto do app.
 * Quem precisa de letra maior amplia a folha inteira ou lê o texto completo.
 *
 * O leitor de tela lê o cabeçalho, cada seção e o rodapé de uma vez, e não linha por linha.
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
        // Mais larga que a folha: um arredondamento do aparelho não pode quebrar a linha.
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
