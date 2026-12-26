import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { fundoDe } from '../../../tests/apoio/fundo'
import { sistema } from '../../../tests/apoio/react-native'
import { estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { LOCALIDADE_PADRAO } from '@/localidades'
import { TelaAjuda } from './TelaAjuda'

vi.mock('expo-router', () => ({ useRouter: () => ({}) }))

const { termos, canais, fontes } = LOCALIDADE_PADRAO.ajuda

const abrir = () =>
  renderizar(
    <LocalidadeProvider>
      <TelaAjuda />
    </LocalidadeProvider>,
  )

beforeEach(() => {
  sistema.modo = 'light'
  sistema.alertas = []
  sistema.linksAbertos = []
  sistema.semNavegador = false
})

it('avisa que não é orientação jurídica antes de qualquer explicação', async () => {
  const lidos = todos(await abrir(), 'Text').map(textoDe)
  const aviso = lidos.indexOf('Não é orientação jurídica')
  expect(aviso).toBeGreaterThan(-1)
  expect(aviso).toBeLessThan(lidos.indexOf(termos[0]!.explicacao))
})

it.each([...termos, ...canais])('$nome mostra a fonte e a data', async (item) => {
  const lidos = todos(await abrir(), 'Text').map(textoDe)
  const origem = lidos.slice(lidos.indexOf(item.explicacao) + 1).find((t) => t.startsWith('Fonte:'))
  const [ano, mes, dia] = item.fonte.consultadaEm.split('-')
  expect(lidos).toContain(item.explicacao)
  expect(origem).toContain(item.fonte.nome)
  expect(origem).toContain(item.trecho ?? '')
  expect(origem).toContain(`Conferida em ${dia}/${mes}/${ano}.`)
})

describe('sem internet', () => {
  it('abre com tudo escrito e sem pedir nada à rede', async () => {
    const rede = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem internet'))
    const lidos = todos(await abrir(), 'Text').map(textoDe)
    for (const { explicacao } of [...termos, ...canais]) expect(lidos).toContain(explicacao)
    for (const contato of canais.flatMap(({ contatos = [] }) => contatos)) {
      expect(lidos).toContain(contato)
    }
    expect(rede).not.toHaveBeenCalled()
    expect(sistema.linksAbertos).toEqual([])
    rede.mockRestore()
  })

  it('o link que não abre mostra o endereço', async () => {
    sistema.semNavegador = true
    await tocar(await abrir(), 'Pressable', 'Abrir Fala.BR')
    expect(sistema.alertas).toMatchObject([{ titulo: 'Não deu para abrir o link' }])
    expect(sistema.alertas[0]!.mensagem).toContain('https://falabr.cgu.gov.br/')
  })
})

it('cada fonte e cada site abre o próprio endereço, e avisa que precisa de internet', async () => {
  const tela = await abrir()
  const links = todos(tela, 'Pressable').filter((no) => textoDe(no).startsWith('Abrir'))
  for (const link of links) {
    expect(link.props.accessibilityHint).toContain('precisa de internet')
    ;(link.props.onPress as () => void)()
  }
  const esperados = [...canais.flatMap(({ site }) => site ?? []), ...fontes.map(({ url }) => url)]
  expect(sistema.linksAbertos).toEqual(esperados)
})

it.each(['light', 'dark'] as const)('tem contraste AA no modo %s', async (modo) => {
  sistema.modo = modo
  for (const texto of todos(await abrir(), 'Text')) {
    const cor = estiloDe(texto).color as string
    expect(contraste(cor, fundoDe(texto, false)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
  }
})
