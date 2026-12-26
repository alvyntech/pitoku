import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { fundoDe } from '../../../tests/apoio/fundo'
import { Platform, sistema } from '../../../tests/apoio/react-native'
import { margens } from '../../../tests/apoio/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { ABAS } from './abas'
import { BarraDeAbas } from './BarraDeAbas'

const router = vi.hoisted(() => ({ navigate: vi.fn() }))
vi.mock('expo-router', () => ({ useRouter: () => router }))

const navigateToTab = vi.fn()
const emit = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  emit.mockReturnValue({ defaultPrevented: false })
  sistema.modo = 'light'
  sistema.fontScale = 1
  sistema.largura = 360
  Object.assign(margens, { left: 0, right: 0 })
  Platform.OS = 'android'
})

function abrir(index: number) {
  const routes = ABAS.map(({ rota }) => ({ key: `chave-${rota}`, name: rota }))
  return renderizar(
    <LocalidadeProvider>
      <BarraDeAbas
        state={{ index, routes }}
        emitter={{ emit } as never}
        navigateToTab={navigateToTab}
      />
    </LocalidadeProvider>,
  )
}

const NOMES = ['Hoje', 'Diário', 'Plano escolar', 'Reunião']

describe.each(NOMES.map((nome, index) => ({ nome, index })))('em $nome', ({ nome, index }) => {
  it('o leitor de tela ouve a aba atual, e só ela, como selecionada', async () => {
    const barra = await abrir(index)
    const abas = todos(barra, 'Pressable').filter((no) => no.props.accessibilityRole === 'tab')
    expect(abas.map(textoDe)).toEqual(NOMES)
    const selecionadas = abas.filter(
      (no) => (no.props.accessibilityState as { selected: boolean }).selected,
    )
    expect(selecionadas.map(textoDe)).toEqual([nome])
  })

  it('a aba atual tem um traço, e não só outra cor', async () => {
    const barra = await abrir(index)
    const comTraco = todos(barra, 'Pressable').filter((item) =>
      todos(item, 'View').some((no) => {
        const { height, backgroundColor } = estiloDe(no)
        return height === 3 && backgroundColor !== 'transparent'
      }),
    )
    expect(comTraco.map(textoDe)).toEqual([nome])
  })
})

it('no iPhone, o rótulo diz a posição, porque o papel de aba não é anunciado', async () => {
  Platform.OS = 'ios'
  const aba = achar(await abrir(1), 'Pressable', 'Diário, aba 2 de 4')
  expect(aba.props.accessibilityRole).toBe('button')
  expect(aba.props.accessibilityState).toEqual({ selected: true })
})

it('tocar em outra aba leva até ela, e tocar na atual não', async () => {
  const barra = await abrir(0)
  await tocar(barra, 'Pressable', 'Reunião')
  expect(navigateToTab).toHaveBeenCalledExactlyOnceWith('chave-reuniao')
  await tocar(barra, 'Pressable', 'Hoje')
  expect(navigateToTab).toHaveBeenCalledOnce()
  expect(emit).toHaveBeenCalledTimes(2)
})

it.each([0, 1, 2, 3])('o novo registro abre a partir da aba %i', async (index) => {
  await tocar(await abrir(index), 'Pressable', 'Registrar')
  expect(router.navigate).toHaveBeenCalledExactlyOnceWith('/novo-registro')
})

it.each(['light', 'dark'] as const)('contraste AA no modo %s', async (modo) => {
  sistema.modo = modo
  const barra = await abrir(0)
  for (const pressed of [false, true]) {
    for (const texto of todos(barra, 'Text')) {
      const cor = estiloDe(texto).color as string
      expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icone of todos(barra, 'Svg')) {
      const cor = icone.props.stroke as string
      expect(contraste(cor, fundoDe(icone, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
    }
  }
})

describe('letra grande', () => {
  it('no tamanho normal, cada item é uma coluna com ícone', async () => {
    expect(todos(await abrir(0), 'Svg')).toHaveLength(5)
  })

  it.each([1.3, 2, 3.1])('em %f vezes, os itens podem quebrar em linhas', async (fontScale) => {
    sistema.fontScale = fontScale
    const barra = await abrir(0)
    expect(todos(barra, 'Svg')).toHaveLength(0)
    const [abas] = todos(barra, 'View').filter((no) => no.props.accessibilityRole === 'tablist')
    expect(estiloDe(abas!)).toMatchObject({ flexWrap: 'wrap', maxWidth: '100%' })
    expect(estiloDe(abas!.parent!)).toMatchObject({ flexWrap: 'wrap' })
  })

  it('em tela larga, vale a largura da barra, e não a da janela', async () => {
    sistema.largura = 820
    expect(todos(await abrir(0), 'Svg')).toHaveLength(5)
    sistema.fontScale = 2.643
    expect(todos(await abrir(0), 'Svg')).toHaveLength(0)
  })

  it('as margens laterais da tela contam', async () => {
    sistema.largura = 640
    sistema.fontScale = 2
    expect(todos(await abrir(0), 'Svg')).toHaveLength(5)
    Object.assign(margens, { left: 48, right: 48 })
    expect(todos(await abrir(0), 'Svg')).toHaveLength(0)
  })

  it('todo item tem pelo menos 48 de lado', async () => {
    for (const item of todos(await abrir(0), 'Pressable')) {
      expect(estiloDe(item).minHeight).toBeGreaterThanOrEqual(48)
      expect(estiloDe(item).minWidth).toBeGreaterThanOrEqual(48)
    }
  })
})
