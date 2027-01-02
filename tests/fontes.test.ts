import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

import { TYPOGRAPHY } from '@/design-system/tokens'

const raiz = fileURLToPath(new URL('..', import.meta.url))

type Fontes = {
  ios: { fonts: string[] }
  android: {
    fonts: { fontFamily: string; fontDefinitions: { path: string; weight: number }[] }[]
  }
}
const { expo } = JSON.parse(readFileSync(raiz + 'app.json', 'utf8')) as {
  expo: { plugins: (string | [string, Fontes])[] }
}
const { ios, android } = expo.plugins.find(
  (plugin): plugin is [string, Fontes] => plugin[0] === 'expo-font',
)![1]

/** Lê do arquivo a família e o peso, que é como o iOS encontra a fonte. */
function identidade(arquivo: string) {
  const dados = readFileSync(raiz + arquivo)
  const tabela = (nome: string) => {
    for (let i = 12; ; i += 16) {
      if (dados.toString('latin1', i, i + 4) === nome) return dados.readUInt32BE(i + 8)
    }
  }
  const nomes = tabela('name')
  const textos = nomes + dados.readUInt16BE(nomes + 4)
  const familias = new Map<number, string>()
  for (let i = 0; i < dados.readUInt16BE(nomes + 2); i++) {
    const registro = nomes + 6 + i * 12
    if (dados.readUInt16BE(registro) !== 3) continue
    const inicio = textos + dados.readUInt16BE(registro + 10)
    const bytes = dados.subarray(inicio, inicio + dados.readUInt16BE(registro + 8))
    familias.set(dados.readUInt16BE(registro + 6), Buffer.from(bytes).swap16().toString('utf16le'))
  }
  return `${familias.get(16) ?? familias.get(1)} ${dados.readUInt16BE(tabela('OS/2') + 4)}`
}

const usadas = new Set(Object.values(TYPOGRAPHY).map((t) => `${t.fontFamily} ${t.fontWeight}`))

it('o iOS embute todas as fontes usadas, e só elas', () => {
  expect(new Set(ios.fonts.map(identidade))).toEqual(usadas)
})

it('o Android embute todas as fontes usadas, com a família e o peso certos', () => {
  const declaradas = android.fonts.flatMap(({ fontFamily, fontDefinitions }) =>
    fontDefinitions.map(({ path, weight }) => {
      expect(identidade(path)).toBe(`${fontFamily} ${weight}`)
      return `${fontFamily} ${weight}`
    }),
  )
  expect(new Set(declaradas)).toEqual(usadas)
})
