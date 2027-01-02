// Calcula o layout com o Yoga, o mesmo motor do React Native, e a largura das letras da fonte do app.
// Mostra se algo cabe em um tamanho de tela. Não substitui um aparelho: a quebra de linha do sistema
// pode ser um pouco diferente.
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

import { margens } from './react-native-safe-area-context'
import { estiloDe, textoDe } from './renderizar'

const FONTES: Record<string, string> = {
  'Inter 400': 'inter/400Regular/Inter_400Regular.ttf',
  'Inter 600': 'inter/600SemiBold/Inter_600SemiBold.ttf',
  'Inter 700': 'inter/700Bold/Inter_700Bold.ttf',
  'Montserrat 600': 'montserrat/600SemiBold/Montserrat_600SemiBold.ttf',
}

/** Lê do arquivo da fonte a altura natural da linha e a largura de cada letra, para 1 de tamanho. */
function abrirFonte(caminho: string) {
  const dados = readFileSync(
    fileURLToPath(new URL(`../../node_modules/@expo-google-fonts/${caminho}`, import.meta.url)),
  )
  const tabela = (nome: string) => {
    for (let i = 0; i < dados.readUInt16BE(4); i++) {
      const registro = 12 + i * 16
      if (dados.toString('latin1', registro, registro + 4) === nome)
        return dados.readUInt32BE(registro + 8)
    }
    throw new Error(`${caminho} não tem a tabela ${nome}`)
  }
  const [hhea, hmtx, cmap] = [tabela('hhea'), tabela('hmtx'), tabela('cmap')]
  const unidades = dados.readUInt16BE(tabela('head') + 18)
  const medidas = dados.readUInt16BE(hhea + 34)

  // Formato 4: cobre todas as letras do português.
  let letras = -1
  for (let i = 0; i < dados.readUInt16BE(cmap + 2); i++) {
    const inicio = cmap + dados.readUInt32BE(cmap + 4 + i * 8 + 4)
    if (dados.readUInt16BE(inicio) === 4) letras = inicio
  }
  if (letras < 0) throw new Error(`${caminho} não tem cmap no formato 4`)
  const dobro = dados.readUInt16BE(letras + 6)

  const desenho = (codigo: number) => {
    for (let i = 0; i < dobro; i += 2) {
      const fim = letras + 14 + i
      if (dados.readUInt16BE(fim) < codigo) continue
      const inicio = fim + dobro + 2
      const primeiro = dados.readUInt16BE(inicio)
      if (primeiro > codigo) return 0
      const soma = dados.readUInt16BE(inicio + dobro)
      const posicao = inicio + 2 * dobro
      const salto = dados.readUInt16BE(posicao)
      if (salto === 0) return (codigo + soma) & 0xffff
      const achado = dados.readUInt16BE(posicao + salto + 2 * (codigo - primeiro))
      return achado && (achado + soma) & 0xffff
    }
    return 0
  }

  return {
    linha:
      (dados.readInt16BE(hhea + 4) - dados.readInt16BE(hhea + 6) + dados.readInt16BE(hhea + 8)) /
      unidades,
    largura: (texto: string) =>
      [...texto].reduce((soma, letra) => {
        const indice = Math.min(desenho(letra.codePointAt(0)!), medidas - 1)
        return soma + dados.readUInt16BE(hmtx + indice * 4) / unidades
      }, 0),
  }
}

// Lidas ao importar: dentro do primeiro teste que mede, um disco ocupado contaria no tempo dele.
const abertas = new Map(
  Object.entries(FONTES).map(([nome, caminho]) => [nome, abrirFonte(caminho)] as const),
)
function fonte(nome: string) {
  const achada = abertas.get(nome)
  if (!achada) throw new Error(`Fonte sem arquivo: ${nome}`)
  return achada
}

/** A largura deste texto em uma linha só, para 1 de tamanho. O nome é como “Inter 400”. */
export const larguraNaFonte = (nome: string, texto: string) => fonte(nome).largura(texto)

/** A largura deste texto em uma linha só, com a fonte e o tamanho do elemento. */
export function larguraDe(texto: string, no: TestInstance, fontScale = 1) {
  const { fontFamily, fontWeight, fontSize } = estiloDe(no)
  return (
    fonte(`${fontFamily as string} ${fontWeight as string}`).largura(texto) *
    (fontSize as number) *
    fontScale
  )
}

function medirTexto(no: TestInstance, fontScale: number) {
  const { fontFamily, fontWeight, fontSize, lineHeight } = estiloDe(no) as {
    fontFamily: string
    fontWeight: string
    fontSize: number
    lineHeight?: number
  }
  const { linha, largura } = fonte(`${fontFamily} ${fontWeight}`)
  const tamanho = fontSize * fontScale
  const palavras = textoDe(no)
    .split(' ')
    .map((palavra) => largura(palavra) * tamanho)
  const espaco = largura(' ') * tamanho
  const alturaDaLinha = lineHeight ? lineHeight * fontScale : linha * tamanho

  return (disponivel: number, modo: MeasureMode) => {
    const limite = modo === MeasureMode.Undefined ? Infinity : disponivel
    const linhas = [0]
    for (const palavra of palavras) {
      const atual = linhas.at(-1)!
      const junto = atual === 0 ? palavra : atual + espaco + palavra
      if (atual > 0 && junto > limite) linhas.push(palavra)
      else linhas[linhas.length - 1] = junto
      // Uma palavra maior que a linha é partida em quantas forem precisas.
      for (let resto = linhas.at(-1)!; resto > limite && limite > 0; resto -= limite) {
        linhas[linhas.length - 1] = limite
        linhas.push(resto - limite)
      }
    }
    const maior = Math.min(Math.max(...linhas), limite)
    return {
      width: modo === MeasureMode.Exactly ? disponivel : Math.ceil(maior * 100) / 100,
      height: linhas.length * alturaDaLinha,
    }
  }
}

const ALINHAR = {
  auto: Align.Auto,
  'flex-start': Align.FlexStart,
  center: Align.Center,
  'flex-end': Align.FlexEnd,
  stretch: Align.Stretch,
}
const JUSTIFICAR = {
  'flex-start': Justify.FlexStart,
  center: Justify.Center,
  'flex-end': Justify.FlexEnd,
  'space-between': Justify.SpaceBetween,
}

type Aplicar = (node: Node, valor: never) => void
const APLICAR: Record<string, Aplicar> = {
  flexDirection: (n, v: 'row' | 'column') =>
    n.setFlexDirection(v === 'row' ? FlexDirection.Row : FlexDirection.Column),
  flexWrap: (n, v: 'wrap') => n.setFlexWrap(v === 'wrap' ? Wrap.Wrap : Wrap.NoWrap),
  flex: (n, v: number) => n.setFlex(v),
  flexGrow: (n, v: number) => n.setFlexGrow(v),
  flexShrink: (n, v: number) => n.setFlexShrink(v),
  flexBasis: (n, v: number) => n.setFlexBasis(v),
  alignItems: (n, v: keyof typeof ALINHAR) => n.setAlignItems(ALINHAR[v]),
  alignSelf: (n, v: keyof typeof ALINHAR) => n.setAlignSelf(ALINHAR[v]),
  justifyContent: (n, v: keyof typeof JUSTIFICAR) => n.setJustifyContent(JUSTIFICAR[v]),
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
// Não mudam o tamanho nem o lugar de nada.
const SEM_EFEITO =
  /^(color|backgroundColor|border\w*(Color|Radius)|overflow|textAlign(Vertical)?|font\w+|lineHeight)$/

function aplicar(node: Node, estilo: Record<string, unknown>) {
  for (const [nome, valor] of Object.entries(estilo)) {
    if (valor === undefined || SEM_EFEITO.test(nome)) continue
    // Um estilo que a conta ignorasse daria um resultado errado sem aviso.
    if (!APLICAR[nome]) throw new Error(`medir.ts ainda não conhece o estilo ${nome}`)
    APLICAR[nome](node, valor as never)
  }
}

export type Caixa = { topo: number; base: number; esquerda: number; direita: number }

/** O retângulo de cada elemento em uma tela deste tamanho, com a rolagem no começo. */
export function medir(
  raiz: TestInstance,
  {
    width: largura,
    height: altura,
    fontScale = 1,
  }: { width: number; height: number; fontScale?: number },
) {
  const nos = new Map<TestInstance, Node>()

  const montar = (no: TestInstance): Node => {
    const node = Yoga.Node.create()
    nos.set(no, node)
    if (no.type === 'Svg') {
      aplicar(node, { width: no.props.width, height: no.props.height })
      return node
    }
    const estilo = estiloDe(no)
    if (no.type === 'Text') {
      aplicar(node, estilo)
      node.setMeasureFunc(medirTexto(no, fontScale))
      return node
    }
    // O estilo de base da ScrollView no React Native, que também é o da lista.
    if (no.type === 'ScrollView' || no.type === 'SectionList')
      aplicar(node, { flexGrow: 1, flexShrink: 1 })
    if (no.type === 'SafeAreaView') {
      const bordas = (no.props.edges ?? [
        'top',
        'right',
        'bottom',
        'left',
      ]) as (keyof typeof margens)[]
      const lados = { top: Edge.Top, right: Edge.Right, bottom: Edge.Bottom, left: Edge.Left }
      for (const borda of bordas) node.setPadding(lados[borda], margens[borda])
    }
    aplicar(node, estilo)
    no.children
      .filter((filho) => typeof filho !== 'string')
      .filter(({ type }) => type !== 'Modal')
      .forEach((filho, i) => node.insertChild(montar(filho), i))
    return node
  }

  const tela = montar(raiz)
  tela.setWidth(largura)
  tela.setHeight(altura)
  tela.calculateLayout(largura, altura)

  const caixas = new Map<TestInstance, Caixa>()
  const percorrer = (no: TestInstance, x: number, y: number) => {
    const node = nos.get(no)
    if (!node) return
    const { left, top, width, height } = node.getComputedLayout()
    const caixa = {
      esquerda: x + left,
      topo: y + top,
      direita: x + left + width,
      base: y + top + height,
    }
    caixas.set(no, caixa)
    for (const filho of no.children)
      if (typeof filho !== 'string') percorrer(filho, caixa.esquerda, caixa.topo)
  }
  percorrer(raiz, 0, 0)
  tela.freeRecursive()

  return (no: TestInstance): Caixa => {
    const caixa = caixas.get(no)
    if (!caixa) throw new Error('O elemento não está na tela medida')
    return caixa
  }
}
