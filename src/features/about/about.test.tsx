import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { backgroundOf } from '../../../tests/helpers/background'
import { measure } from '../../../tests/helpers/measure'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { insets } from '../../../tests/helpers/react-native-safe-area-context'
import { find, styleOf, render, textOf, press, findAll } from '../../../tests/helpers/render'
import { Sheet } from '@/design-system/Sheet'
import { RegionProvider } from '@/features/region/RegionProvider'
import { AboutCard } from './AboutCard'
import { EMAIL, POLICY_URL } from './links'
import { libraries, texts } from './licenses.json'
import { LicensesScreen } from './LicensesScreen'
import { AboutScreen } from './AboutScreen'

const app = vi.hoisted(() => ({ navigate: vi.fn(), expoConfig: { version: '7.8.9' } }))
vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useRouter: () => app,
}))
vi.mock('@/design-system/Sheet', { spy: true })
vi.mock('expo-constants', () => ({ default: app }))

const root = fileURLToPath(new URL('../../..', import.meta.url))
const open = (ScreenComponent: () => React.ReactNode) =>
  render(
    <RegionProvider>
      <ScreenComponent />
    </RegionProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  Platform.OS = 'ios'
  Object.assign(insets, { top: 47, right: 0, bottom: 34, left: 0 })
  Object.assign(fakeSystem, { scheme: 'light', alerts: [], openedLinks: [], noBrowser: false })
})

it('the card in Settings opens the screen', async () => {
  await press(await open(AboutCard), 'Pressable', 'Ver sobre o Pitoku')
  expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/about')
})

it('offline, tells where the data stays, what happens when it is erased and what the app does not do', async () => {
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No internet'))
  const text = textOf(await open(AboutScreen))
  expect(text).toContain('Só neste aparelho, cifrado.')
  expect(text).toContain('O diário vai junto.')
  expect(text).toContain('Não faz diagnóstico, não dá parecer e não dá nota à escola.')
  expect(network).not.toHaveBeenCalled()
  expect(fakeSystem.openedLinks).toEqual([])
  network.mockRestore()
})

it('only on iPhone warns that the key may remain', async () => {
  const notice = 'A chave do diário pode continuar no iPhone'
  expect(textOf(await open(AboutScreen))).toContain(notice)
  Platform.OS = 'android'
  expect(textOf(await open(AboutScreen))).not.toContain(notice)
})

it('at 390 × 844, the explanation fits without scrolling', async () => {
  const screen = await open(AboutScreen)
  const box = measure(findAll(screen, 'SafeAreaView')[0]!, { width: 390, height: 844 })
  const last = findAll(screen, 'Text').find((node) =>
    textOf(node).startsWith('Não faz diagnóstico'),
  )!
  expect(box(last).bottom).toBeLessThanOrEqual(box(findAll(screen, 'ScrollView')[0]!).bottom)
})

it('shows the version from the app configuration', async () => {
  find(await open(AboutScreen), 'Text', 'Versão 7.8.9')
})

describe('policy and contact', () => {
  it('are the same as on the site', () => {
    const page = readFileSync(`${root}site/privacidade/index.html`, 'utf8')
    expect(page).toContain(`<link rel="canonical" href="${POLICY_URL}">`)
    expect(page).toContain(`href="mailto:${EMAIL}`)
  })

  it('open only with a press', async () => {
    const screen = await open(AboutScreen)
    await press(screen, 'Pressable', 'Ler a política: Política de privacidade')
    await press(screen, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    expect(fakeSystem.openedLinks).toEqual([POLICY_URL, `mailto:${EMAIL}`])
  })

  it('if they do not open, the address appears in writing', async () => {
    fakeSystem.noBrowser = true
    const screen = await open(AboutScreen)
    await press(screen, 'Pressable', 'Ler a política: Política de privacidade')
    await press(screen, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    const [policy, email] = fakeSystem.alerts
    expect(policy!.message).toContain(POLICY_URL)
    expect(email!.title).toBe('Não deu para abrir o e-mail')
    expect(email!.message).toContain(EMAIL)
    expect(email!.message).not.toContain('mailto:')
  })
})

describe('licenses', () => {
  it('open from the About screen', async () => {
    await press(await open(AboutScreen), 'Pressable', 'Ver as licenças')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/licenses')
  })

  it('pressing a name shows its license', async () => {
    const screen = await open(LicensesScreen)
    expect(findAll(screen, 'Modal')).toEqual([])
    await press(screen, 'Pressable', 'SQLCipherBSD-3-Clause')
    const sheet = textOf(findAll(screen, 'Modal')[0]!)
    expect(sheet).toContain('ZETETIC LLC')
    expect(sheet).toContain('Redistributions in binary form must reproduce')
    await press(screen, 'Pressable', 'Fechar')
    expect(findAll(screen, 'Modal')).toEqual([])
  })

  it('when it closes, the text stays on the sheet until the sheet is gone', async () => {
    const screen = await open(LicensesScreen)
    await press(screen, 'Pressable', 'SQLCipherBSD-3-Clause')
    await press(screen, 'Pressable', 'Fechar')
    const { visible, title, children } = vi.mocked(Sheet).mock.lastCall![0]
    expect({ visible, title }).toEqual({ visible: false, title: 'SQLCipher' })
    expect(textOf(await render(<>{children}</>))).toContain('ZETETIC LLC')
  })

  it('include the code of others copied inside the libraries', () => {
    const licenseText = (name: string) => texts[libraries.find((b) => b.name === name)!.text]
    expect(licenseText('React Navigation')).toContain('2017 React Navigation Contributors')
    expect(licenseText('PyTorch')).toContain('Idiap Research Institute')
  })

  // CI rebuilds the whole list. Here, only what can be known without generating the app bundle.
  it('include every library chosen by the project that ships in the app', () => {
    const { dependencies } = JSON.parse(readFileSync(`${root}package.json`, 'utf8')) as {
      dependencies: object
    }
    const names = libraries.map(({ name }) => name)
    const missing = Object.keys(dependencies).filter((name) => !names.includes(name))
    // Only used on the web. Another one here? Run npm run licenses.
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
    fakeSystem.scheme = scheme
    const screen = await open(ScreenComponent)
    for (const pressed of [false, true]) {
      for (const text of findAll(screen, 'Text')) {
        const color = styleOf(text).color as string
        expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(
          4.5,
        )
      }
    }
  })
})
