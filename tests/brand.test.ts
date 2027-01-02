import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import { describe, expect, it } from 'vitest'

import { BACKGROUND } from '@/features/splash/background'

const SIDE = 1024
const root = fileURLToPath(new URL('..', import.meta.url))
const read = (file: string) => readFileSync(root + file)

type Splash = {
  image: string
  imageWidth: number
  backgroundColor: string
  dark: { backgroundColor: string }
}
const { expo } = JSON.parse(read('app.json').toString()) as {
  expo: {
    icon: string
    ios: { icon: { light: string; dark: string; tinted: string } }
    android: { adaptiveIcon: { foregroundImage: string; monochromeImage: string } }
    plugins: (string | [string, Splash])[]
  }
}
const splash = expo.plugins.find(
  (plugin): plugin is [string, Splash] => plugin[0] === 'expo-splash-screen',
)![1]
const { light, dark, tinted } = expo.ios.icon
const { foregroundImage, monochromeImage } = expo.android.adaptiveIcon

const draw = (svg: string) => new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels

// resvg reads the PNG, so no other library is needed.
const pixels = (png: string) =>
  draw(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIDE}" height="${SIDE}"><image width="${SIDE}" height="${SIDE}" href="data:image/png;base64,${read(png).toString('base64')}"/></svg>`,
  )

// Distance from the center to the farthest visible pixel.
function symbolRadius(png: string) {
  const image = pixels(png)
  let radius = 0
  for (let i = 0; i < SIDE * SIDE; i++) {
    if (image[i * 4 + 3]! === 0) continue
    const x = (i % SIDE) + 0.5 - SIDE / 2
    const y = Math.floor(i / SIDE) + 0.5 - SIDE / 2
    radius = Math.max(radius, Math.hypot(x, y))
  }
  return radius
}

const everyPixel = (
  png: string,
  matches: (r: number, g: number, b: number, a: number) => boolean,
) => {
  const image = pixels(png)
  for (let i = 0; i < image.length; i += 4) {
    if (!matches(image[i]!, image[i + 1]!, image[i + 2]!, image[i + 3]!)) return false
  }
  return true
}

describe('brand images', () => {
  it.each([
    [expo.icon, 'icone'],
    [light, 'icone'],
    [dark, 'ios-escuro'],
    [tinted, 'ios-tingido'],
    [foregroundImage, 'android-foreground'],
    [monochromeImage, 'android-mono'],
    [splash.image, 'simbolo'],
  ])('%s is 1024 × 1024 and matches %s.svg', (png, svg) => {
    const header = read(png)
    expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([SIDE, SIDE])

    const done = pixels(png)
    const expected = draw(read(`docs/design/branding/${svg}.svg`).toString())
    let largestDifference = 0
    for (let i = 0; i < expected.length; i++) {
      largestDifference = Math.max(largestDifference, Math.abs(done[i]! - expected[i]!))
    }
    // Slack for rounding differences between processors.
    expect(largestDifference, 'run npm run icons').toBeLessThanOrEqual(3)
  })
})

it.each([
  ['assets/brand/bird.png', 'docs/design/assets/passarinho-diario.svg', 1360],
  ...[
    ['full-day', 'dia-completo'],
    ['short-day', 'dia-encurtado'],
    ['stay-home', 'ficar-em-casa'],
    ['incident', 'incidente'],
    ['chat', 'conversa'],
    ['worked', 'funcionou'],
  ].map(([png, svg]) => [`assets/entries/${png}.png`, `site/desenhos/${svg}.svg`, 240] as const),
] as const)('%s matches %s', (file, svg, width) => {
  const png = read(file)
  const height = png.readUInt32BE(20)
  const done = draw(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`,
  )
  const expected = new Resvg(read(svg).toString(), {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  }).render()
  expect([png.readUInt32BE(16), height]).toEqual([width, expected.height])
  const different = expected.pixels.filter((value, i) => Math.abs(done[i]! - value) > 3).length
  expect(different, 'run npm run icons').toBe(0)
})

describe('Android', () => {
  // Of the 108 dp layers, every mask shows at least the central 66 dp circle.
  it.each([foregroundImage, monochromeImage])('no mask cuts %s', (png) => {
    expect(symbolRadius(png)).toBeLessThanOrEqual((33 / 108) * SIDE)
  })

  // Android 12 crops the splash icon to a 192 dp circle.
  it('the system does not cut the splash symbol', () => {
    expect((symbolRadius(splash.image) / SIDE) * splash.imageWidth).toBeLessThanOrEqual(96)
  })
})

describe('iOS', () => {
  it('the light and tinted icons have no transparency', () => {
    expect(everyPixel(light, (_r, _g, _b, a) => a === 255)).toBe(true)
    expect(everyPixel(tinted, (_r, _g, _b, a) => a === 255)).toBe(true)
  })

  it('the dark icon leaves the background to the system', () => {
    expect(pixels(dark)[3]).toBe(0)
  })

  it('the tinted icon only has shades of gray', () => {
    expect(everyPixel(tinted, (r, g, b) => r === g && g === b)).toBe(true)
  })
})

it('the splash has the same background as the app in both modes', () => {
  expect(splash.backgroundColor).toBe(BACKGROUND.light)
  expect(splash.dark.backgroundColor).toBe(BACKGROUND.dark)
})
