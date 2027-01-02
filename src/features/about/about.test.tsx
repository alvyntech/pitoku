import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/helpers/contrast'
import { fundoDe } from '../../../tests/helpers/background'
import { medir } from '../../../tests/helpers/measure'
import { Platform, sistema } from '../../../tests/helpers/react-native'
import { margens } from '../../../tests/helpers/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/helpers/render'
import { Sheet } from '@/design-system/Sheet'
import { RegionProvider } from '@/features/region/RegionProvider'
import { AboutCard } from './AboutCard'
import { EMAIL, POLICY_URL } from './links'
import { libraries, texts } from './licenses.json'
import { LicensesScreen } from './LicensesScreen'
import { AboutScreen } from './AboutScreen'

const app = vi.hoisted(() => ({ navigate: vi.fn(), expoConfig: { version: '7.8.9' } }))
vi.mock('expo-router', () => ({ useRouter: () => app }))
vi.mock('@/design-system/Sheet', { spy: true })
vi.mock('expo-constants', () => ({ default: app }))

const root = fileURLToPath(new URL('../../..', import.meta.url))
const open = (ScreenComponent: () => React.ReactNode) =>
  renderizar(
    <RegionProvider>
      <ScreenComponent />
    </RegionProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  Platform.OS = 'ios'
  Object.assign(margens, { top: 47, right: 0, bottom: 34, left: 0 })
  Object.assign(sistema, { modo: 'light', alertas: [], linksAbertos: [], semNavegador: false })
})

it('the card in Settings opens the screen', async () => {
  await tocar(await open(AboutCard), 'Pressable', 'Ver sobre o Pitoku')
  expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/about')
})

it('offline, tells where the data stays, what happens when it is erased and what the app does not do', async () => {
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem internet'))
  const text = textoDe(await open(AboutScreen))
  expect(text).toContain('Só neste aparelho, cifrado.')
  expect(text).toContain('O diário vai junto.')
  expect(text).toContain('Não faz diagnóstico, não dá parecer e não dá nota à escola.')
  expect(network).not.toHaveBeenCalled()
  expect(sistema.linksAbertos).toEqual([])
  network.mockRestore()
})

it('only on iPhone warns that the key may remain', async () => {
  const notice = 'A chave do diário pode continuar no iPhone'
  expect(textoDe(await open(AboutScreen))).toContain(notice)
  Platform.OS = 'android'
  expect(textoDe(await open(AboutScreen))).not.toContain(notice)
})

it('at 390 × 844, the explanation fits without scrolling', async () => {
  const screen = await open(AboutScreen)
  const box = medir(todos(screen, 'SafeAreaView')[0]!, { width: 390, height: 844 })
  const last = todos(screen, 'Text').find((node) =>
    textoDe(node).startsWith('Não faz diagnóstico'),
  )!
  expect(box(last).base).toBeLessThanOrEqual(box(todos(screen, 'ScrollView')[0]!).base)
})

it('shows the version from the app configuration', async () => {
  achar(await open(AboutScreen), 'Text', 'Versão 7.8.9')
})

describe('policy and contact', () => {
  it('are the same as on the site', () => {
    const page = readFileSync(`${root}site/privacidade/index.html`, 'utf8')
    expect(page).toContain(`<link rel="canonical" href="${POLICY_URL}">`)
    expect(page).toContain(`href="mailto:${EMAIL}`)
  })

  it('open only with a press', async () => {
    const screen = await open(AboutScreen)
    await tocar(screen, 'Pressable', 'Ler a política: Política de privacidade')
    await tocar(screen, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    expect(sistema.linksAbertos).toEqual([POLICY_URL, `mailto:${EMAIL}`])
  })

  it('if they do not open, the address appears in writing', async () => {
    sistema.semNavegador = true
    const screen = await open(AboutScreen)
    await tocar(screen, 'Pressable', 'Ler a política: Política de privacidade')
    await tocar(screen, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    const [policy, email] = sistema.alertas
    expect(policy!.mensagem).toContain(POLICY_URL)
    expect(email!.title).toBe('Não deu para abrir o e-mail')
    expect(email!.mensagem).toContain(EMAIL)
    expect(email!.mensagem).not.toContain('mailto:')
  })
})

describe('licenses', () => {
  it('open from the About screen', async () => {
    await tocar(await open(AboutScreen), 'Pressable', 'Ver as licenças')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/licenses')
  })

  it('pressing a name shows its license', async () => {
    const screen = await open(LicensesScreen)
    expect(todos(screen, 'Modal')).toEqual([])
    await tocar(screen, 'Pressable', 'SQLCipherBSD-3-Clause')
    const sheet = textoDe(todos(screen, 'Modal')[0]!)
    expect(sheet).toContain('ZETETIC LLC')
    expect(sheet).toContain('Redistributions in binary form must reproduce')
    await tocar(screen, 'Pressable', 'Fechar')
    expect(todos(screen, 'Modal')).toEqual([])
  })

  it('when it closes, the text stays on the sheet until the sheet is gone', async () => {
    const screen = await open(LicensesScreen)
    await tocar(screen, 'Pressable', 'SQLCipherBSD-3-Clause')
    await tocar(screen, 'Pressable', 'Fechar')
    const { visible, title, children } = vi.mocked(Sheet).mock.lastCall![0]
    expect({ visible, title }).toEqual({ visible: false, title: 'SQLCipher' })
    expect(textoDe(await renderizar(<>{children}</>))).toContain('ZETETIC LLC')
  })

  it('include the code of others copied inside the libraries', () => {
    const licenseText = (name: string) => texts[libraries.find((b) => b.name === name)!.text]
    expect(licenseText('React Navigation')).toContain('2017 React Navigation Contributors')
    expect(licenseText('PyTorch')).toContain('Idiap Research Institute')
  })

  // O CI refaz a lista inteira. Aqui, o que dá para saber sem gerar o pacote do app.
  it('include every library chosen by the project that ships in the app', () => {
    const { dependencies } = JSON.parse(readFileSync(`${root}package.json`, 'utf8')) as {
      dependencies: object
    }
    const names = libraries.map(({ name }) => name)
    const missing = Object.keys(dependencies).filter((name) => !names.includes(name))
    // Só serve para a web. Outra aqui? Rode npm run licencas.
    expect(missing).toEqual(['react-dom'])
  })

  it('have a license text for each name', () => {
    for (const { name, license, text } of libraries) {
      expect(license, name).not.toBe('')
      expect(texts[text], name).toMatch(/copyright/i)
    }
  })
})

describe.each([AboutScreen, LicensesScreen])('AA contrast: %o', (ScreenComponent) => {
  it.each(['light', 'dark'] as const)('%s mode', async (scheme) => {
    sistema.modo = scheme
    const screen = await open(ScreenComponent)
    for (const pressed of [false, true]) {
      for (const text of todos(screen, 'Text')) {
        const color = estiloDe(text).color as string
        expect(contraste(color, fundoDe(text, pressed)), textoDe(text)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
