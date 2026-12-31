import { describe, expect, it } from 'vitest'

import { contraste } from '../../tests/apoio/contraste'
import { ESCALAS_ANDROID, spParaDp } from '../../tests/apoio/escala-android'
import { CORES, PAPEL, TEXTO, TOQUE_MINIMO, type Cor } from './tokens'

// Texto: 4,5:1 (WCAG 1.4.3).
const TEXTOS: [Cor, Cor[]][] = [
  ['texto', ['fundo', 'cartao', 'suave', 'destaqueSuave']],
  ['textoSecundario', ['fundo', 'cartao', 'suave', 'destaqueSuave']],
  ['destaque', ['fundo', 'cartao', 'suave', 'destaqueSuave']],
  ['textoSobreAcao', ['acao', 'acaoPressionada', 'acaoPerigo', 'acaoPerigoPressionada']],
  ['positivo', ['positivoSuave', 'cartao']],
  ['aguardando', ['aguardandoSuave', 'cartao']],
  ['perigo', ['fundo', 'cartao', 'suave']],
  ['textoSobreAviso', ['aviso', 'avisoPressionado']],
  ['destaqueSobreAviso', ['aviso', 'avisoPressionado']],
]

// Controles e ícones: 3:1 (WCAG 1.4.11).
const CONTROLES: [Cor, Cor[]][] = [
  ['contorno', ['fundo', 'cartao', 'suave', 'destaqueSuave']],
  ['iconeSobreAviso', ['aviso']],
]

const pares = (lista: [Cor, Cor[]][], minimo: number) =>
  lista.flatMap(([frente, fundos]) => fundos.map((fundo) => [frente, fundo, minimo] as const))

describe.each(['claro', 'escuro'] as const)('contraste no modo %s', (modo) => {
  it.each([...pares(TEXTOS, 4.5), ...pares(CONTROLES, 3)])(
    '%s sobre %s chega a %s:1',
    (frente, fundo, minimo) => {
      const cores = CORES[modo]
      expect(contraste(cores[frente], cores[fundo])).toBeGreaterThanOrEqual(minimo)
    },
  )
})

it('a folha da reunião tem contraste de sobra para a impressão em preto e branco', () => {
  expect(contraste(PAPEL.texto, PAPEL.fundo)).toBeGreaterThanOrEqual(7)
  expect(contraste(PAPEL.linha, PAPEL.fundo)).toBeGreaterThanOrEqual(3)
})

it('mede o contraste como a WCAG', () => {
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})

it('o alvo de toque cobre 48 dp e 44 pt', () => {
  expect(TOQUE_MINIMO).toBeGreaterThanOrEqual(48)
})

it('converte sp como o Android 14', () => {
  expect(spParaDp(20, 2)).toBe(34)
  expect(spParaDp(26, 2)).toBeCloseTo(36.67, 2)
})

// Altura natural da Inter: ascent 1984 e descent 494, em 2048 unidades. Sem lineHeight, é ela que vale.
const ALTURA_DA_INTER = (1984 + 494) / 2048

it.each(Object.entries(TEXTO))(
  'a linha do texto %s cabe a letra em toda escala',
  (_nome, texto) => {
    if (!('lineHeight' in texto)) return
    const { fontSize, lineHeight } = texto
    expect(lineHeight / fontSize).toBeGreaterThanOrEqual(ALTURA_DA_INTER)
    for (const escala of ESCALAS_ANDROID) {
      const proporcao = spParaDp(lineHeight, escala) / spParaDp(fontSize, escala)
      expect(proporcao, `letra em ${escala}`).toBeGreaterThanOrEqual(ALTURA_DA_INTER)
    }
  },
)
