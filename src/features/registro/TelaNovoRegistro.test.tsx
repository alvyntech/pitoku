import { act } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'

import { sistema } from '../../../tests/apoio/react-native'
import { achar, renderizar, tocar } from '../../../tests/apoio/renderizar'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'
import { TelaNovoRegistro } from './TelaNovoRegistro'

type Bloqueio = (opcoes: { repeat: () => void }) => void

// O Expo Router entrega ao mesmo lugar o botão da tela, o Voltar do Android e o gesto do iPhone.
const tela = vi.hoisted(() => ({
  protegida: false,
  bloqueio: undefined as Bloqueio | undefined,
  sair: vi.fn(),
  desligar: vi.fn(),
}))

const tentarSair = () =>
  act(async () => {
    if (tela.protegida) tela.bloqueio?.({ repeat: tela.sair })
    else tela.sair()
  })

vi.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => true, back: tentarSair }),
  usePreventRemove: (protegida: boolean, bloqueio: Bloqueio) => {
    tela.protegida = protegida
    tela.bloqueio = bloqueio
    return tela.desligar
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
  sistema.alertas = []
})

async function abrir(texto: string) {
  const raiz = await renderizar(
    <LocalidadeProvider>
      <TelaNovoRegistro />
    </LocalidadeProvider>,
  )
  const campo = achar(raiz, 'TextInput', 'O que aconteceu?')
  await act(async () => (campo.props.onChangeText as (valor: string) => void)(texto))
  return raiz
}

const responder = (rotulo: string) =>
  act(async () => {
    const botao = sistema.alertas[0]!.botoes.find(({ text }) => text === rotulo)
    if (!botao) throw new Error(`Sem a resposta “${rotulo}”`)
    botao.onPress?.()
  })

it.each(['', '   '])('sem texto (%j), sai sem perguntar', async (texto) => {
  await tocar(await abrir(texto), 'Pressable', 'Fechar')
  expect(tela.sair).toHaveBeenCalledOnce()
  expect(sistema.alertas).toEqual([])
})

it('com texto, pergunta antes de sair e fica se a pessoa quiser continuar', async () => {
  const raiz = await abrir('Exemplo inventado')
  await tocar(raiz, 'Pressable', 'Fechar')
  expect(sistema.alertas).toMatchObject([{ titulo: 'Sair sem guardar?' }])

  await responder('Continuar escrevendo')

  expect(tela.sair).not.toHaveBeenCalled()
  expect(tela.protegida).toBe(true)
  expect(achar(raiz, 'TextInput', 'O que aconteceu?').props.value).toBe('Exemplo inventado')
})

it('com texto, sai quando a pessoa confirma', async () => {
  await abrir('Exemplo inventado')
  await tentarSair()
  await responder('Sair sem guardar')
  expect(tela.sair).toHaveBeenCalledOnce()
  expect(tela.protegida).toBe(false)
})

it('depois de guardar, a tela libera a saída sem perguntar', async () => {
  let liberarSaida = () => {}
  function Formulario() {
    const liberar = useConfirmarSaida(true)
    return <button onClick={() => (liberarSaida = liberar)} />
  }
  const raiz = await renderizar(
    <LocalidadeProvider>
      <Formulario />
    </LocalidadeProvider>,
  )
  expect(tela.protegida).toBe(true)
  ;(raiz.queryAll(({ type }) => type === 'button')[0]!.props.onClick as () => void)()

  await act(async () => liberarSaida())

  expect(tela.desligar).toHaveBeenCalledOnce()
  expect(tela.protegida).toBe(false)
  expect(sistema.alertas).toEqual([])
})
