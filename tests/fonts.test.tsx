import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

import { TYPOGRAPHY } from '@/design-system/tokens'
import { PreviewPage } from '@/features/meeting/PreviewPage'
import { findAll, render, styleOf } from './helpers/render'

const root = fileURLToPath(new URL('..', import.meta.url))

type Fonts = {
  ios: { fonts: string[] }
  android: {
    fonts: { fontFamily: string; fontDefinitions: { path: string; weight: number }[] }[]
  }
}
const { expo } = JSON.parse(readFileSync(root + 'app.json', 'utf8')) as {
  expo: { plugins: (string | [string, Fonts])[] }
}
const { ios, android } = expo.plugins.find(
  (plugin): plugin is [string, Fonts] => plugin[0] === 'expo-font',
)![1]

/** Reads the family and the weight from the file, which is how iOS finds the font. */
function identity(file: string) {
  const data = readFileSync(root + file)
  const table = (name: string) => {
    for (let i = 12; ; i += 16) {
      if (data.toString('latin1', i, i + 4) === name) return data.readUInt32BE(i + 8)
    }
  }
  const names = table('name')
  const texts = names + data.readUInt16BE(names + 4)
  const families = new Map<number, string>()
  for (let i = 0; i < data.readUInt16BE(names + 2); i++) {
    const tableRecord = names + 6 + i * 12
    if (data.readUInt16BE(tableRecord) !== 3) continue
    const start = texts + data.readUInt16BE(tableRecord + 10)
    const bytes = data.subarray(start, start + data.readUInt16BE(tableRecord + 8))
    families.set(
      data.readUInt16BE(tableRecord + 6),
      Buffer.from(bytes).swap16().toString('utf16le'),
    )
  }
  return `${families.get(16) ?? families.get(1)} ${data.readUInt16BE(table('OS/2') + 4)}`
}

/** The page of the meeting stays in Inter on both systems, like the PDF. */
async function fontsOfThePage() {
  const page = {
    title: 'Reunião escolar',
    subtitle: [],
    sections: [
      {
        id: 'worked' as const,
        title: 'O que funcionou',
        empty: ['Nada.'],
        items: [],
        more: null,
        omitted: 0,
      },
    ],
    notice: null,
    signature: 'Registro da família',
    omitted: 0,
    truncated: 0,
  }
  return findAll(await render(<PreviewPage page={page} scale={1} />), 'Text').map((text) =>
    styleOf(text),
  )
}

/** What has no family uses the font of the system, which does not go in the app. */
const fontsIn = (texts: { fontFamily?: unknown; fontWeight?: unknown }[]) =>
  new Set(
    texts
      .filter(({ fontFamily }) => fontFamily)
      .map(({ fontFamily, fontWeight }) => `${fontFamily as string} ${fontWeight as string}`),
  )

it('iOS embeds every font in use, and only those', async () => {
  const used = fontsIn([...Object.values(TYPOGRAPHY.ios), ...(await fontsOfThePage())])
  expect(used).toEqual(new Set(['Montserrat 600', 'Inter 400', 'Inter 700']))
  expect(new Set(ios.fonts.map(identity))).toEqual(used)
})

it('Android embeds every font in use, with the right family and weight', async () => {
  const declared = android.fonts.flatMap(({ fontFamily, fontDefinitions }) =>
    fontDefinitions.map(({ path, weight }) => {
      expect(identity(path)).toBe(`${fontFamily} ${weight}`)
      return `${fontFamily} ${weight}`
    }),
  )
  const used = fontsIn([...Object.values(TYPOGRAPHY.android), ...(await fontsOfThePage())])
  expect(new Set(declared)).toEqual(used)
})
