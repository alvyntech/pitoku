import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import { describe, expect, it } from 'vitest'

import { BACKGROUND } from '@/features/splash/background'

const LADO = 1024
const raiz = fileURLToPath(new URL('..', import.meta.url))
const ler = (arquivo: string) => readFileSync(raiz + arquivo)

type Abertura = {
  image: string
  imageWidth: number
  backgroundColor: string
  dark: { backgroundColor: string }
}
const { expo } = JSON.parse(ler('app.json').toString()) as {
  expo: {
    icon: string
    ios: { icon: { light: string; dark: string; tinted: string } }
    android: { adaptiveIcon: { foregroundImage: string; monochromeImage: string } }
    plugins: (string | [string, Abertura])[]
  }
}
const abertura = expo.plugins.find(
  (plugin): plugin is [string, Abertura] => plugin[0] === 'expo-splash-screen',
)![1]
const { light, dark, tinted } = expo.ios.icon
const { foregroundImage, monochromeImage } = expo.android.adaptiveIcon

const desenhar = (svg: string) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels

// O resvg lê o PNG, então não é preciso outra biblioteca.
const pixels = (png: string) =>
  desenhar(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}"><image width="${LADO}" height="${LADO}" href="data:image/png;base64,${ler(png).toString('base64')}"/></svg>`,
  )

// Distância do centro até o pixel visível mais longe.
function raioDoSimbolo(png: string) {
  const imagem = pixels(png)
  let raio = 0
  for (let i = 0; i < LADO * LADO; i++) {
    if (imagem[i * 4 + 3]! === 0) continue
    const x = (i % LADO) + 0.5 - LADO / 2
    const y = Math.floor(i / LADO) + 0.5 - LADO / 2
    raio = Math.max(raio, Math.hypot(x, y))
  }
  return raio
}

const todosOsPixels = (
  png: string,
  confere: (r: number, g: number, b: number, a: number) => boolean,
) => {
  const imagem = pixels(png)
  for (let i = 0; i < imagem.length; i += 4) {
    if (!confere(imagem[i]!, imagem[i + 1]!, imagem[i + 2]!, imagem[i + 3]!)) return false
  }
  return true
}

describe('imagens da marca', () => {
  it.each([
    [expo.icon, 'icone'],
    [light, 'icone'],
    [dark, 'ios-escuro'],
    [tinted, 'ios-tingido'],
    [foregroundImage, 'android-foreground'],
    [monochromeImage, 'android-mono'],
    [abertura.image, 'simbolo'],
  ])('%s é 1024 × 1024 e corresponde a %s.svg', (png, svg) => {
    const cabecalho = ler(png)
    expect([cabecalho.readUInt32BE(16), cabecalho.readUInt32BE(20)]).toEqual([LADO, LADO])

    const feito = pixels(png)
    const esperado = desenhar(ler(`docs/design/branding/${svg}.svg`).toString())
    let maiorDiferenca = 0
    for (let i = 0; i < esperado.length; i++) {
      maiorDiferenca = Math.max(maiorDiferenca, Math.abs(feito[i]! - esperado[i]!))
    }
    // Folga para arredondamento entre processadores.
    expect(maiorDiferenca, 'rode npm run icones').toBeLessThanOrEqual(3)
  })
})

it.each([
  ['assets/marca/passarinho.png', 'docs/design/assets/passarinho-diario.svg', 1360],
  ...['dia-completo', 'dia-encurtado', 'ficar-em-casa', 'incidente', 'conversa', 'funcionou'].map(
    (tipo) => [`assets/registros/${tipo}.png`, `site/desenhos/${tipo}.svg`, 240] as const,
  ),
] as const)('%s corresponde a %s', (arquivo, svg, largura) => {
  const png = ler(arquivo)
  const altura = png.readUInt32BE(20)
  const feito = desenhar(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}"><image width="${largura}" height="${altura}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`,
  )
  const esperado = new Resvg(ler(svg).toString(), {
    fitTo: { mode: 'width', value: largura },
    font: { loadSystemFonts: false },
  }).render()
  expect([png.readUInt32BE(16), altura]).toEqual([largura, esperado.height])
  const diferentes = esperado.pixels.filter((valor, i) => Math.abs(feito[i]! - valor) > 3).length
  expect(diferentes, 'rode npm run icones').toBe(0)
})

describe('Android', () => {
  // Das camadas de 108 dp, toda máscara mostra ao menos o círculo central de 66 dp.
  it.each([foregroundImage, monochromeImage])('nenhuma máscara corta %s', (png) => {
    expect(raioDoSimbolo(png)).toBeLessThanOrEqual((33 / 108) * LADO)
  })

  // O Android 12 recorta o ícone da abertura em um círculo de 192 dp.
  it('o sistema não corta o símbolo da abertura', () => {
    expect((raioDoSimbolo(abertura.image) / LADO) * abertura.imageWidth).toBeLessThanOrEqual(96)
  })
})

describe('iOS', () => {
  it('os ícones claro e tingido não têm transparência', () => {
    expect(todosOsPixels(light, (_r, _g, _b, a) => a === 255)).toBe(true)
    expect(todosOsPixels(tinted, (_r, _g, _b, a) => a === 255)).toBe(true)
  })

  it('o ícone escuro deixa o fundo para o sistema', () => {
    expect(pixels(dark)[3]).toBe(0)
  })

  it('o ícone tingido só tem tons de cinza', () => {
    expect(todosOsPixels(tinted, (r, g, b) => r === g && g === b)).toBe(true)
  })
})

it('a abertura tem o mesmo fundo do app nos dois modos', () => {
  expect(abertura.backgroundColor).toBe(BACKGROUND.light)
  expect(abertura.dark.backgroundColor).toBe(BACKGROUND.dark)
})
