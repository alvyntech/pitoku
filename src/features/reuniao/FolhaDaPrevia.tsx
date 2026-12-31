import { StyleSheet, Text, View } from 'react-native'

import { PAPEL } from '@/design-system/tokens'
import {
  FOLHA,
  type ItemDaPagina,
  type PaginaDoResumo,
  type SecaoDaPagina,
} from '@/domain/pagina-do-resumo'

const MARCADOR = '•'
const UTIL = FOLHA.largura - 2 * FOLHA.margem
const ALTURA_DO_TITULO = 28

type Props = {
  pagina: PaginaDoResumo
  /** Quantos pontos da tela valem um ponto do papel. */
  escala: number
}

const juntar = (linhas: readonly (string | null)[]) => linhas.filter(Boolean).join(' ')
/** Uma pausa entre um item e o seguinte, sem repetir a pontuação da família. */
const comPonto = (texto: string) => (/[.!?…]$/.test(texto) ? texto : `${texto}.`)
const paraOuvir = ({ titulo, itens, vazio, mais }: SecaoDaPagina) =>
  juntar([
    `${titulo}.`,
    ...vazio,
    ...itens.map(({ linhas, pergunta }) => comPonto(juntar([...linhas, ...pergunta]))),
    mais,
  ])

/**
 * A folha A4 de `paginarResumo`, no tamanho pedido. É um desenho do papel: as linhas já vêm prontas e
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
        color: PAPEL.texto,
        // Mais larga que a folha: um arredondamento do aparelho não pode quebrar a linha.
        width: 2 * FOLHA.largura * escala,
      }}
    >
      {texto}
    </Text>
  )
  const recuada = (texto: string, chave: string, marcador = '') => (
    <View key={chave} style={[estilos.recuada, { height: FOLHA.linha * escala }]}>
      <View style={{ width: FOLHA.recuo * escala }}>
        {marcador !== '' && linha(marcador, FOLHA.letra.corpo, FOLHA.linha)}
      </View>
      {linha(texto, FOLHA.letra.corpo, FOLHA.linha)}
    </View>
  )
  const item = ({ id, linhas, pergunta }: ItemDaPagina) => [
    ...linhas.map((texto, i) => recuada(texto, `${id} ${i}`, i === 0 ? MARCADOR : '')),
    ...pergunta.map((texto, i) => recuada(texto, `${id} pergunta ${i}`)),
  ]

  return (
    <View
      style={[
        estilos.folha,
        {
          width: FOLHA.largura * escala,
          height: FOLHA.altura * escala,
          padding: FOLHA.margem * escala,
        },
      ]}
    >
      <View
        accessible
        accessibilityLabel={juntar([`${pagina.titulo}.`, ...pagina.subtitulo])}
        style={{ height: FOLHA.cabecalho * escala }}
      >
        {linha(pagina.titulo, FOLHA.letra.titulo, ALTURA_DO_TITULO, true)}
        {pagina.subtitulo.map((texto, i) => (
          <View key={i}>{linha(texto, FOLHA.letra.subtitulo, FOLHA.linha)}</View>
        ))}
      </View>

      {pagina.secoes.map((secao) => (
        <View
          key={secao.id}
          accessible
          accessibilityLabel={paraOuvir(secao)}
          style={{ paddingBottom: FOLHA.entreSecoes * escala }}
        >
          <View style={{ height: FOLHA.tituloDaSecao * escala }}>
            {linha(secao.titulo, FOLHA.letra.secao, 18, true)}
          </View>
          {secao.vazio.map((texto, i) => recuada(texto, `vazio ${i}`))}
          {secao.itens.map(item)}
          {secao.mais && recuada(secao.mais, 'mais')}
        </View>
      ))}

      <View style={estilos.sobra} />
      <View
        accessible
        accessibilityLabel={juntar([pagina.aviso, pagina.assinatura])}
        style={[estilos.rodape, { height: FOLHA.rodape * escala }]}
      >
        <View style={{ height: 1, width: UTIL * escala, backgroundColor: PAPEL.linha }} />
        <View>
          {pagina.aviso && linha(pagina.aviso, FOLHA.letra.rodape, FOLHA.linha)}
          {linha(pagina.assinatura, FOLHA.letra.rodape, FOLHA.linha)}
        </View>
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  folha: { backgroundColor: PAPEL.fundo, overflow: 'hidden' },
  recuada: { flexDirection: 'row' },
  sobra: { flex: 1 },
  rodape: { justifyContent: 'space-between' },
})
