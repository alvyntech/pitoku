import { StyleSheet, Text, View } from 'react-native'

import { PAPER } from '@/design-system/tokens'
import {
  PAGE,
  BULLET,
  type PageItem,
  type SummaryPage,
  type PageSection,
} from '@/domain/summary-page'

const UTIL = PAGE.width - 2 * PAGE.margin

type Props = {
  pagina: SummaryPage
  /** Quantos pontos da tela valem um ponto do papel. */
  escala: number
}

const juntar = (linhas: readonly (string | null)[]) => linhas.filter(Boolean).join(' ')
/** Uma pausa entre um item e o seguinte, sem repetir a pontuação da família. */
const comPonto = (texto: string) => (/[.!?…]$/.test(texto) ? texto : `${texto}.`)
const paraOuvir = ({ title: titulo, items: itens, empty: vazio, more: mais }: PageSection) =>
  juntar([
    `${titulo}.`,
    ...vazio,
    ...itens.map(({ lines: linhas, question: pergunta }) =>
      comPonto(juntar([...linhas, ...pergunta])),
    ),
    mais,
  ])

/**
 * A folha A4 de `paginateSummary`, no tamanho pedido. É um desenho do papel: as linhas já vêm prontas e
 * não quebram de novo. Por isso a letra não segue o tamanho do sistema aqui, ao contrário do resto do app.
 * Quem precisa de letra maior amplia a folha inteira ou lê o texto completo.
 *
 * O leitor de tela lê o cabeçalho, cada seção e o rodapé de uma vez, e não linha por linha.
 */
export function FolhaDaPrevia({ pagina, escala }: Props) {
  const linha = (texto: string, tamanho: number, altura: number, forte = false) => (
    <Text
      allowFontScaling={false}
      style={{
        fontFamily: 'Inter',
        fontWeight: forte ? '700' : '400',
        fontSize: tamanho * escala,
        lineHeight: altura * escala,
        color: PAPER.text,
        // Mais larga que a folha: um arredondamento do aparelho não pode quebrar a linha.
        width: 2 * PAGE.width * escala,
      }}
    >
      {texto}
    </Text>
  )
  const recuada = (texto: string, chave: string, marcador = '') => (
    <View key={chave} style={[estilos.recuada, { height: PAGE.line * escala }]}>
      <View style={{ width: PAGE.indent * escala }}>
        {marcador !== '' && linha(marcador, PAGE.fontSize.body, PAGE.line)}
      </View>
      {linha(texto, PAGE.fontSize.body, PAGE.line)}
    </View>
  )
  const item = ({ id, lines: linhas, question: pergunta }: PageItem) => [
    ...linhas.map((texto, i) => recuada(texto, `${id} ${i}`, i === 0 ? BULLET : '')),
    ...pergunta.map((texto, i) => recuada(texto, `${id} pergunta ${i}`)),
  ]

  return (
    <View
      style={[
        estilos.folha,
        {
          width: PAGE.width * escala,
          height: PAGE.height * escala,
          padding: PAGE.margin * escala,
        },
      ]}
    >
      <View
        accessible
        accessibilityLabel={juntar([`${pagina.title}.`, ...pagina.subtitle])}
        style={{ height: PAGE.header * escala }}
      >
        {linha(pagina.title, PAGE.fontSize.title, PAGE.titleLine, true)}
        {pagina.subtitle.map((texto, i) => (
          <View key={i}>{linha(texto, PAGE.fontSize.subtitle, PAGE.line)}</View>
        ))}
      </View>

      {pagina.sections.map((secao) => (
        <View
          key={secao.id}
          accessible
          accessibilityLabel={paraOuvir(secao)}
          style={{ paddingBottom: PAGE.sectionGap * escala }}
        >
          <View style={{ height: PAGE.sectionTitle * escala }}>
            {linha(secao.title, PAGE.fontSize.section, PAGE.sectionLine, true)}
          </View>
          {secao.empty.map((texto, i) => recuada(texto, `vazio ${i}`))}
          {secao.items.map(item)}
          {secao.more && recuada(secao.more, 'more')}
        </View>
      ))}

      <View style={estilos.sobra} />
      <View
        accessible
        accessibilityLabel={juntar([pagina.notice, pagina.signature])}
        style={[estilos.rodape, { height: PAGE.footer * escala }]}
      >
        <View style={{ height: 1, width: UTIL * escala, backgroundColor: PAPER.separator }} />
        <View>
          {pagina.notice && linha(pagina.notice, PAGE.fontSize.footer, PAGE.line)}
          {linha(pagina.signature, PAGE.fontSize.footer, PAGE.line)}
        </View>
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  folha: { backgroundColor: PAPER.background, overflow: 'hidden' },
  recuada: { flexDirection: 'row' },
  sobra: { flex: 1 },
  rodape: { justifyContent: 'space-between' },
})
