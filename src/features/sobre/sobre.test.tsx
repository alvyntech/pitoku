import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { fundoDe } from '../../../tests/apoio/fundo'
import { medir } from '../../../tests/apoio/medir'
import { Platform, sistema } from '../../../tests/apoio/react-native'
import { margens } from '../../../tests/apoio/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { CartaoSobre } from './CartaoSobre'
import { EMAIL, POLITICA } from './enderecos'
import { bibliotecas, textos } from './licencas.json'
import { TelaLicencas } from './TelaLicencas'
import { TelaSobre } from './TelaSobre'

const app = vi.hoisted(() => ({ navigate: vi.fn(), expoConfig: { version: '7.8.9' } }))
vi.mock('expo-router', () => ({ useRouter: () => app }))
vi.mock('@/design-system/FolhaInferior', { spy: true })
vi.mock('expo-constants', () => ({ default: app }))

const raiz = fileURLToPath(new URL('../../..', import.meta.url))
const abrir = (Tela: () => React.ReactNode) =>
  renderizar(
    <LocalidadeProvider>
      <Tela />
    </LocalidadeProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  Platform.OS = 'ios'
  Object.assign(margens, { top: 47, right: 0, bottom: 34, left: 0 })
  Object.assign(sistema, { modo: 'light', alertas: [], linksAbertos: [], semNavegador: false })
})

it('o cartão de Ajustes abre a tela', async () => {
  await tocar(await abrir(CartaoSobre), 'Pressable', 'Ver sobre o Pitoku')
  expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/sobre')
})

it('sem internet, conta onde os dados ficam, o que acontece ao apagar e o que o app não faz', async () => {
  const rede = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem internet'))
  const texto = textoDe(await abrir(TelaSobre))
  expect(texto).toContain('Só neste aparelho, cifrado.')
  expect(texto).toContain('O diário vai junto.')
  expect(texto).toContain('Não faz diagnóstico, não dá parecer e não dá nota à escola.')
  expect(rede).not.toHaveBeenCalled()
  expect(sistema.linksAbertos).toEqual([])
  rede.mockRestore()
})

it('só no iPhone avisa que a chave pode ficar', async () => {
  const aviso = 'A chave do diário pode continuar no iPhone'
  expect(textoDe(await abrir(TelaSobre))).toContain(aviso)
  Platform.OS = 'android'
  expect(textoDe(await abrir(TelaSobre))).not.toContain(aviso)
})

it('em 390 × 844, a explicação cabe sem rolar', async () => {
  const tela = await abrir(TelaSobre)
  const caixa = medir(todos(tela, 'SafeAreaView')[0]!, { largura: 390, altura: 844 })
  const ultima = todos(tela, 'Text').find((no) => textoDe(no).startsWith('Não faz diagnóstico'))!
  expect(caixa(ultima).base).toBeLessThanOrEqual(caixa(todos(tela, 'ScrollView')[0]!).base)
})

it('mostra a versão que veio na configuração do app', async () => {
  achar(await abrir(TelaSobre), 'Text', 'Versão 7.8.9')
})

describe('política e contato', () => {
  it('são os mesmos do site', () => {
    const pagina = readFileSync(`${raiz}site/privacidade/index.html`, 'utf8')
    expect(pagina).toContain(`<link rel="canonical" href="${POLITICA}">`)
    expect(pagina).toContain(`href="mailto:${EMAIL}`)
  })

  it('abrem só com o toque', async () => {
    const tela = await abrir(TelaSobre)
    await tocar(tela, 'Pressable', 'Ler a política: Política de privacidade')
    await tocar(tela, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    expect(sistema.linksAbertos).toEqual([POLITICA, `mailto:${EMAIL}`])
  })

  it('se não abrirem, o endereço aparece por escrito', async () => {
    sistema.semNavegador = true
    const tela = await abrir(TelaSobre)
    await tocar(tela, 'Pressable', 'Ler a política: Política de privacidade')
    await tocar(tela, 'Pressable', `Escrever um e-mail: ${EMAIL}`)
    const [politica, email] = sistema.alertas
    expect(politica!.mensagem).toContain(POLITICA)
    expect(email!.titulo).toBe('Não deu para abrir o e-mail')
    expect(email!.mensagem).toContain(EMAIL)
    expect(email!.mensagem).not.toContain('mailto:')
  })
})

describe('licenças', () => {
  it('abrem a partir da tela Sobre', async () => {
    await tocar(await abrir(TelaSobre), 'Pressable', 'Ver as licenças')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/licencas')
  })

  it('o toque em um nome mostra a licença dele', async () => {
    const tela = await abrir(TelaLicencas)
    expect(todos(tela, 'Modal')).toEqual([])
    await tocar(tela, 'Pressable', 'SQLCipherBSD-3-Clause')
    const folha = textoDe(todos(tela, 'Modal')[0]!)
    expect(folha).toContain('ZETETIC LLC')
    expect(folha).toContain('Redistributions in binary form must reproduce')
    await tocar(tela, 'Pressable', 'Fechar')
    expect(todos(tela, 'Modal')).toEqual([])
  })

  it('ao fechar, o texto continua na folha até ela sumir', async () => {
    const tela = await abrir(TelaLicencas)
    await tocar(tela, 'Pressable', 'SQLCipherBSD-3-Clause')
    await tocar(tela, 'Pressable', 'Fechar')
    const { visivel, titulo, children } = vi.mocked(FolhaInferior).mock.lastCall![0]
    expect({ visivel, titulo }).toEqual({ visivel: false, titulo: 'SQLCipher' })
    expect(textoDe(await renderizar(<>{children}</>))).toContain('ZETETIC LLC')
  })

  it('têm o código de outros copiado dentro das bibliotecas', () => {
    const textoDa = (nome: string) => textos[bibliotecas.find((b) => b.nome === nome)!.texto]
    expect(textoDa('React Navigation')).toContain('2017 React Navigation Contributors')
    expect(textoDa('PyTorch')).toContain('Idiap Research Institute')
  })

  // O CI refaz a lista inteira. Aqui, o que dá para saber sem gerar o pacote do app.
  it('têm toda biblioteca escolhida pelo projeto que vai no app', () => {
    const { dependencies } = JSON.parse(readFileSync(`${raiz}package.json`, 'utf8')) as {
      dependencies: object
    }
    const nomes = bibliotecas.map(({ nome }) => nome)
    const faltam = Object.keys(dependencies).filter((nome) => !nomes.includes(nome))
    // Só serve para a web. Outra aqui? Rode npm run licencas.
    expect(faltam).toEqual(['react-dom'])
  })

  it('têm um texto de licença para cada nome', () => {
    for (const { nome, licenca, texto } of bibliotecas) {
      expect(licenca, nome).not.toBe('')
      expect(textos[texto], nome).toMatch(/copyright/i)
    }
  })
})

describe.each([TelaSobre, TelaLicencas])('contraste AA: %o', (Tela) => {
  it.each(['light', 'dark'] as const)('modo %s', async (modo) => {
    sistema.modo = modo
    const tela = await abrir(Tela)
    for (const pressed of [false, true]) {
      for (const texto of todos(tela, 'Text')) {
        const cor = estiloDe(texto).color as string
        expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
