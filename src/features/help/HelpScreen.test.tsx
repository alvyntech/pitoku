import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/helpers/contrast'
import { fundoDe } from '../../../tests/helpers/background'
import { sistema } from '../../../tests/helpers/react-native'
import { estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/helpers/render'
import { RegionProvider } from '@/features/region/RegionProvider'
import { DEFAULT_REGION } from '@/regions'
import { HelpScreen } from './HelpScreen'

vi.mock('expo-router', () => ({ useRouter: () => ({}) }))

const { terms, services, sources } = DEFAULT_REGION.help

const open = () =>
  renderizar(
    <RegionProvider>
      <HelpScreen />
    </RegionProvider>,
  )

beforeEach(() => {
  sistema.modo = 'light'
  sistema.alertas = []
  sistema.linksAbertos = []
  sistema.semNavegador = false
})

it('says that it is not legal advice before any explanation', async () => {
  const loaded = todos(await open(), 'Text').map(textoDe)
  const notice = loaded.indexOf('Não é orientação jurídica')
  expect(notice).toBeGreaterThan(-1)
  expect(notice).toBeLessThan(loaded.indexOf(terms[0]!.explanation))
})

it.each([...terms, ...services])('$name shows the source and the date', async (item) => {
  const loaded = todos(await open(), 'Text').map(textoDe)
  const citation = loaded
    .slice(loaded.indexOf(item.explanation) + 1)
    .find((t) => t.startsWith('Fonte:'))
  const [year, month, day] = item.source.readOn.split('-')
  expect(loaded).toContain(item.explanation)
  expect(citation).toContain(item.source.name)
  expect(citation).toContain(item.excerpt ?? '')
  expect(citation).toContain(`Conferida em ${day}/${month}/${year}.`)
})

describe('offline', () => {
  it('opens with everything written and requests nothing from the network', async () => {
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem internet'))
    const loaded = todos(await open(), 'Text').map(textoDe)
    for (const { explanation } of [...terms, ...services]) expect(loaded).toContain(explanation)
    for (const contact of services.flatMap(({ contacts = [] }) => contacts)) {
      expect(loaded).toContain(contact)
    }
    expect(network).not.toHaveBeenCalled()
    expect(sistema.linksAbertos).toEqual([])
    network.mockRestore()
  })

  it('a link that does not open shows the address', async () => {
    sistema.semNavegador = true
    await tocar(await open(), 'Pressable', 'Abrir o site: Fala.BR')
    expect(sistema.alertas).toMatchObject([{ title: 'Não deu para abrir o link' }])
    expect(sistema.alertas[0]!.mensagem).toContain('https://falabr.cgu.gov.br/')
  })
})

it('each source and each site opens its own address, and says that it needs internet', async () => {
  const screen = await open()
  const links = todos(screen, 'Pressable').filter((node) => textoDe(node).startsWith('Abrir'))
  for (const link of links) {
    expect(link.props.accessibilityHint).toContain('precisa de internet')
    ;(link.props.onPress as () => void)()
  }
  const expected = [...services.flatMap(({ site }) => site ?? []), ...sources.map(({ url }) => url)]
  expect(sistema.linksAbertos).toEqual(expected)
})

it('each link has its own name in the screen reader, which starts with the text of the button', async () => {
  const links = todos(await open(), 'Pressable').filter((node) => textoDe(node).startsWith('Abrir'))
  const names = links.map((node) => node.props.accessibilityLabel as string)
  links.forEach((link, i) => expect(names[i]).toMatch(new RegExp(`^${textoDe(link)}: .`)))
  expect(new Set(names).size).toBe(links.length)
  for (const { name } of sources) expect(names).toContain(`Abrir a página: ${name}`)
})

it('the name of each term, service and source is a header', async () => {
  const headers = todos(await open(), 'Text')
    .filter((node) => node.props.accessibilityRole === 'header')
    .map(textoDe)
  for (const { acronym, name } of terms) {
    expect(headers).toContain(acronym ? `${acronym} · ${name}` : name)
  }
  for (const { name } of [...services, ...sources]) expect(headers).toContain(name)
})

it('Disque 100 leads to the site, where the service in Libras is', async () => {
  await tocar(await open(), 'Pressable', 'Abrir o site: Disque 100')
  expect(sistema.linksAbertos).toEqual(['https://www.gov.br/mdh/pt-br/ondh'])
})

it.each(['light', 'dark'] as const)('has AA contrast in %s mode', async (scheme) => {
  sistema.modo = scheme
  for (const text of todos(await open(), 'Text')) {
    const color = estiloDe(text).color as string
    expect(contraste(color, fundoDe(text, false)), textoDe(text)).toBeGreaterThanOrEqual(4.5)
  }
})
