import { describe, expect, it } from 'vitest'
import { emUmaLinha, larguraMaxima, quebrarEmLinhas } from './linhas'

it('junta quebras e espaços repetidos', () => {
  expect(emUmaLinha('  Saiu\n\n mais\t cedo ')).toBe('Saiu mais cedo')
})

describe('largura', () => {
  it('conta a letra com acento como a letra', () => {
    expect(larguraMaxima('ação')).toBe(larguraMaxima('acao'))
    expect(larguraMaxima('ação'.normalize('NFD'))).toBe(larguraMaxima('acao'))
  })

  it('reserva mais espaço para emoji e outros alfabetos', () => {
    expect(larguraMaxima('ユ')).toBeGreaterThan(1)
    expect(larguraMaxima('🌱')).toBeGreaterThan(1)
  })
})

describe('quebra', () => {
  const texto = 'A pausa na biblioteca ajudou na volta para a sala.'

  it('separa entre palavras e não perde nenhuma', () => {
    const { linhas, cortado } = quebrarEmLinhas(texto, 8)
    expect(linhas.length).toBeGreaterThan(2)
    expect(linhas.join(' ')).toBe(texto)
    expect(linhas.every((linha) => larguraMaxima(linha) <= 8)).toBe(true)
    expect(cortado).toBe(false)
  })

  it('termina em reticências, dentro da largura, quando passa do máximo de linhas', () => {
    const { linhas, cortado } = quebrarEmLinhas(texto, 8, 2)
    expect(linhas).toHaveLength(2)
    expect(linhas[1]).toMatch(/\S…$/)
    expect(texto.startsWith(linhas.join(' ').slice(0, -1))).toBe(true)
    expect(linhas.every((linha) => larguraMaxima(linha) <= 8)).toBe(true)
    expect(cortado).toBe(true)
  })

  it('não corta o texto que cabe justo no máximo', () => {
    const { linhas } = quebrarEmLinhas(texto, 8)
    expect(quebrarEmLinhas(texto, 8, linhas.length)).toEqual({ linhas, cortado: false })
  })

  it('parte uma palavra maior que a linha', () => {
    const { linhas } = quebrarEmLinhas('a'.repeat(50), 6)
    expect(linhas.join('')).toBe('a'.repeat(50))
    expect(linhas.every((linha) => larguraMaxima(linha) <= 6)).toBe(true)
  })

  it('não parte um emoji nem separa o acento da letra', () => {
    const familia = '👩\u{200d}👧'
    expect(quebrarEmLinhas(familia.repeat(3), 4).linhas).toEqual([familia, familia, familia])
    const acentos = 'a\u{303}'.repeat(30)
    const { linhas } = quebrarEmLinhas(acentos, 3)
    expect(linhas.join('')).toBe(acentos)
    expect(linhas.every((linha) => linha.startsWith('a'))).toBe(true)
  })

  it('termina mesmo quando nem uma letra cabe', () => {
    expect(quebrarEmLinhas('oi', 0.1).linhas).toEqual(['o', 'i'])
  })

  it('não faz linha de um texto vazio', () => {
    expect(quebrarEmLinhas('  ', 10)).toEqual({ linhas: [], cortado: false })
  })
})
