import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { backgroundOf } from '../../../tests/helpers/background'
import { fakeSystem } from '../../../tests/helpers/react-native'
import { styleOf, render, textOf, press, findAll } from '../../../tests/helpers/render'
import { RegionProvider } from '@/features/region/RegionProvider'
import { DEFAULT_REGION } from '@/regions'
import { HelpScreen } from './HelpScreen'

vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useRouter: () => ({}),
}))

const { terms, services, sources } = DEFAULT_REGION.help

const open = () =>
  render(
    <RegionProvider>
      <HelpScreen />
    </RegionProvider>,
  )

beforeEach(() => {
  fakeSystem.scheme = 'light'
  fakeSystem.alerts = []
  fakeSystem.openedLinks = []
  fakeSystem.noBrowser = false
})

it('says that it is not legal advice before any explanation', async () => {
  const loaded = findAll(await open(), 'Text').map(textOf)
  const notice = loaded.indexOf('Não é orientação jurídica')
  expect(notice).toBeGreaterThan(-1)
  expect(notice).toBeLessThan(loaded.indexOf(terms[0]!.explanation))
})

it.each([...terms, ...services])('$name shows the source and the date', async (item) => {
  const loaded = findAll(await open(), 'Text').map(textOf)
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
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No internet'))
    const loaded = findAll(await open(), 'Text').map(textOf)
    for (const { explanation } of [...terms, ...services]) expect(loaded).toContain(explanation)
    for (const contact of services.flatMap(({ contacts = [] }) => contacts)) {
      expect(loaded).toContain(contact)
    }
    expect(network).not.toHaveBeenCalled()
    expect(fakeSystem.openedLinks).toEqual([])
    network.mockRestore()
  })

  it('a link that does not open shows the address', async () => {
    fakeSystem.noBrowser = true
    await press(await open(), 'Pressable', 'Abrir o site: Fala.BR')
    expect(fakeSystem.alerts).toMatchObject([{ title: 'Não deu para abrir o link' }])
    expect(fakeSystem.alerts[0]!.message).toContain('https://falabr.cgu.gov.br/')
  })
})

it('each source and each site opens its own address, and says that it needs internet', async () => {
  const screen = await open()
  const links = findAll(screen, 'Pressable').filter((node) => textOf(node).startsWith('Abrir'))
  for (const link of links) {
    expect(link.props.accessibilityHint).toContain('precisa de internet')
    ;(link.props.onPress as () => void)()
  }
  const expected = [...services.flatMap(({ site }) => site ?? []), ...sources.map(({ url }) => url)]
  expect(fakeSystem.openedLinks).toEqual(expected)
})

it('each link has its own name in the screen reader, which starts with the text of the button', async () => {
  const links = findAll(await open(), 'Pressable').filter((node) =>
    textOf(node).startsWith('Abrir'),
  )
  const names = links.map((node) => node.props.accessibilityLabel as string)
  links.forEach((link, i) => expect(names[i]).toMatch(new RegExp(`^${textOf(link)}: .`)))
  expect(new Set(names).size).toBe(links.length)
  for (const { name } of sources) expect(names).toContain(`Abrir a página: ${name}`)
})

it('the name of each term, service and source is a header', async () => {
  const headers = findAll(await open(), 'Text')
    .filter((node) => node.props.accessibilityRole === 'header')
    .map(textOf)
  for (const { acronym, name } of terms) {
    expect(headers).toContain(acronym ? `${acronym} · ${name}` : name)
  }
  for (const { name } of [...services, ...sources]) expect(headers).toContain(name)
})

it('Disque 100 leads to the site, where the service in Libras is', async () => {
  await press(await open(), 'Pressable', 'Abrir o site: Disque 100')
  expect(fakeSystem.openedLinks).toEqual(['https://www.gov.br/mdh/pt-br/ondh'])
})

it.each(['light', 'dark'] as const)('has AA contrast in %s mode', async (scheme) => {
  fakeSystem.scheme = scheme
  for (const text of findAll(await open(), 'Text')) {
    const color = styleOf(text).color as string
    expect(contrast(color, backgroundOf(text, false)), textOf(text)).toBeGreaterThanOrEqual(4.5)
  }
})
