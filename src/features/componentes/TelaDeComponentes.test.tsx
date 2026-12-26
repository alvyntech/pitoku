import type { TestInstance } from 'test-renderer'
import { beforeEach, describe, expect, it } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { sistema } from '../../../tests/apoio/react-native'
import { estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { TelaDeComponentes } from './TelaDeComponentes'

// A tela interna tem todos os componentes e estados, então as regras de docs/design/conventions/interface.md
// são conferidas aqui de uma vez. Componente novo entra na tela e já nasce coberto.

beforeEach(() => {
  sistema.modo = 'light'
  sistema.fontScale = 1
})

async function abrirTudo() {
  const tela = await renderizar(<TelaDeComponentes />)
  await tocar(tela, 'Pressable', 'Abrir folha')
  return tela
}

const ancestrais = (no: TestInstance): TestInstance[] =>
  no.parent ? [no.parent, ...ancestrais(no.parent)] : []

/** O fundo mais próximo atrás do elemento, com os botões soltos ou pressionados. */
function fundoDe(no: TestInstance, pressed: boolean) {
  const cor = ancestrais(no)
    .map((item) => estiloDe(item, pressed).backgroundColor)
    .find(Boolean)
  if (!cor) throw new Error(`Sem fundo atrás de “${textoDe(no)}”`)
  return cor as string
}

const ehVeu = (no: TestInstance) => estiloDe(no).position === 'absolute'

it('a tela mostra todos os componentes', async () => {
  const tela = await abrirTudo()
  expect(todos(tela, 'TextInput')).toHaveLength(4)
  expect(todos(tela, 'Modal')).toHaveLength(1)
  expect(todos(tela, 'Pressable').length).toBeGreaterThan(15)
  const estados = todos(tela, 'Pressable').map(({ props }) => props.accessibilityState)
  expect(estados).toContainEqual({ disabled: true, busy: false })
  expect(estados).toContainEqual({ disabled: true, busy: true })
})

it('todo alvo de toque tem pelo menos 48 de lado', async () => {
  const tela = await abrirTudo()
  const alvos = todos(tela, 'Pressable', 'TextInput').filter((alvo) => !ehVeu(alvo))
  for (const alvo of alvos) {
    const { minHeight, minWidth, height, width } = estiloDe(alvo)
    const nome = (alvo.props.accessibilityLabel as string | undefined) ?? textoDe(alvo)
    expect(minHeight, nome).toBeGreaterThanOrEqual(48)
    expect(minWidth, nome).toBeGreaterThanOrEqual(48)
    expect([height, width], nome).toEqual([undefined, undefined])
  }
})

describe.each(['light', 'dark'] as const)('modo %s', (modo) => {
  it.each([false, true])('contraste AA, com os botões pressionados: %s', async (pressed) => {
    sistema.modo = modo
    const tela = await abrirTudo()

    for (const texto of todos(tela, 'Text')) {
      const cor = estiloDe(texto).color as string
      expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icone of todos(tela, 'Svg')) {
      const cor = icone.props.stroke as string
      expect(contraste(cor, fundoDe(icone, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
    }
    for (const campo of todos(tela, 'TextInput')) {
      const { color, backgroundColor, borderColor } = estiloDe(campo) as Record<string, string>
      const exemplo = campo.props.placeholderTextColor as string
      expect(contraste(color!, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(exemplo, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(borderColor!, fundoDe(campo, pressed))).toBeGreaterThanOrEqual(3)
      expect(contraste(borderColor!, backgroundColor!)).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('letra grande', () => {
  it('nenhum texto limita o tamanho nem corta linhas', async () => {
    const tela = await abrirTudo()
    for (const texto of todos(tela, 'Text', 'TextInput')) {
      expect(texto.props.allowFontScaling).not.toBe(false)
      expect(texto.props.maxFontSizeMultiplier).toBeUndefined()
      expect(texto.props.numberOfLines).toBeUndefined()
    }
  })

  it('nada em volta de um texto tem altura fixa', async () => {
    const tela = await abrirTudo()
    for (const texto of todos(tela, 'Text', 'TextInput')) {
      for (const item of [texto, ...ancestrais(texto)]) {
        const { height, maxHeight } = estiloDe(item)
        expect([height, maxHeight], textoDe(texto)).toEqual([undefined, undefined])
      }
    }
  })

  // Sem isto, o texto em uma linha com ícone empurra o resto para fora da tela.
  it('todo texto ao lado de outro elemento pode quebrar', async () => {
    const tela = await abrirTudo()
    for (const texto of todos(tela, 'Text')) {
      const pai = texto.parent!
      if (estiloDe(pai).flexDirection !== 'row') continue
      const { flex, flexShrink } = estiloDe(texto)
      expect(flex ?? flexShrink, textoDe(texto)).toBe(1)
    }
  })

  // Com `alignSelf`, o elemento fica do tamanho do texto e passaria da borda da tela.
  it('o que se ajusta ao texto não passa da largura disponível', async () => {
    const tela = await abrirTudo()
    const ajustados = todos(tela, 'View').filter((no) => estiloDe(no).alignSelf === 'flex-start')
    expect(ajustados).toHaveLength(3)
    for (const no of ajustados) expect(estiloDe(no).maxWidth, textoDe(no)).toBe('100%')
  })

  it('o ícone cresce com a letra, até o dobro', async () => {
    const tamanhos = async (fontScale: number) => {
      sistema.fontScale = fontScale
      return todos(await renderizar(<TelaDeComponentes />), 'Svg').map(({ props }) => props.width)
    }
    const normal = (await tamanhos(1)) as number[]
    expect(await tamanhos(1.5)).toEqual(normal.map((lado) => lado * 1.5))
    expect(await tamanhos(3.1)).toEqual(normal.map((lado) => lado * 2))
  })
})
