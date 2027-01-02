import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { fundoDe } from '../../../tests/apoio/fundo'
import { sistema } from '../../../tests/apoio/react-native'
import { estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { LOCALIDADE_PADRAO } from '@/localidades'
import { TelaAjuda } from './TelaAjuda'

vi.mock('expo-router', () => ({ useRouter: () => ({}) }))

const { terms: termos, services: canais, sources: fontes } = LOCALIDADE_PADRAO.help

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
  expect(aviso).toBeLessThan(lidos.indexOf(termos[0]!.explanation))
})

it.each([...termos, ...canais])('$nome mostra a fonte e a data', async (item) => {
  const lidos = todos(await abrir(), 'Text').map(textoDe)
  const origem = lidos
    .slice(lidos.indexOf(item.explanation) + 1)
    .find((t) => t.startsWith('Fonte:'))
  const [ano, mes, dia] = item.source.readOn.split('-')
  expect(lidos).toContain(item.explanation)
  expect(origem).toContain(item.source.name)
  expect(origem).toContain(item.excerpt ?? '')
  expect(origem).toContain(`Conferida em ${dia}/${mes}/${ano}.`)
})

describe('sem internet', () => {
  it('abre com tudo escrito e sem pedir nada à rede', async () => {
    const rede = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem internet'))
    const lidos = todos(await abrir(), 'Text').map(textoDe)
    for (const { explanation: explicacao } of [...termos, ...canais])
      expect(lidos).toContain(explicacao)
    for (const contato of canais.flatMap(({ contacts: contatos = [] }) => contatos)) {
      expect(lidos).toContain(contato)
    }
    expect(rede).not.toHaveBeenCalled()
    expect(sistema.linksAbertos).toEqual([])
    rede.mockRestore()
  })

  it('o link que não abre mostra o endereço', async () => {
    sistema.semNavegador = true
    await tocar(await abrir(), 'Pressable', 'Abrir o site: Fala.BR')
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

it('cada link tem um nome só dele no leitor de tela, que começa pelo texto do botão', async () => {
  const links = todos(await abrir(), 'Pressable').filter((no) => textoDe(no).startsWith('Abrir'))
  const nomes = links.map((no) => no.props.accessibilityLabel as string)
  links.forEach((link, i) => expect(nomes[i]).toMatch(new RegExp(`^${textoDe(link)}: .`)))
  expect(new Set(nomes).size).toBe(links.length)
  for (const { name: nome } of fontes) expect(nomes).toContain(`Abrir a página: ${nome}`)
})

it('o nome de cada palavra, canal e fonte é um cabeçalho', async () => {
  const cabecalhos = todos(await abrir(), 'Text')
    .filter((no) => no.props.accessibilityRole === 'header')
    .map(textoDe)
  for (const { acronym: sigla, name: nome } of termos) {
    expect(cabecalhos).toContain(sigla ? `${sigla} · ${nome}` : nome)
  }
  for (const { name: nome } of [...canais, ...fontes]) expect(cabecalhos).toContain(nome)
})

it('o Disque 100 leva ao site, onde fica o atendimento em Libras', async () => {
  await tocar(await abrir(), 'Pressable', 'Abrir o site: Disque 100')
  expect(sistema.linksAbertos).toEqual(['https://www.gov.br/mdh/pt-br/ondh'])
})

it.each(['light', 'dark'] as const)('tem contraste AA no modo %s', async (modo) => {
  sistema.modo = modo
  for (const texto of todos(await abrir(), 'Text')) {
    const cor = estiloDe(texto).color as string
    expect(contraste(cor, fundoDe(texto, false)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
  }
})
