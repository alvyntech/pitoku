import { describe, expect, it } from 'vitest'
import { IDIOMAS } from '@/locales'
import { LOCALIDADE_PADRAO, LOCALIDADES } from '.'

function textosDe(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
  if (typeof valor === 'function') return []
  return Object.values(valor as object).flatMap(textosDe)
}

it('a v1 oferece só o Brasil', () => {
  expect(LOCALIDADES.map(({ codigo }) => codigo)).toEqual(['br'])
  expect(LOCALIDADES).toContain(LOCALIDADE_PADRAO)
})

it('não repete código', () => {
  const codigos = LOCALIDADES.map(({ codigo }) => codigo)
  expect(new Set(codigos).size).toBe(codigos.length)
})

describe.each(LOCALIDADES)('$lugar', (localidade) => {
  it('não tem texto vazio', () => {
    expect(textosDe(localidade).filter((texto) => !texto.trim())).toEqual([])
  })

  it('tem os mesmos anos escolares que a localidade padrão, para o ano guardado continuar valendo', () => {
    expect(localidade.anosEscolares).toHaveLength(LOCALIDADE_PADRAO.anosEscolares.length)
  })

  const { termos, canais, fontes } = localidade.ajuda

  it('explica cada sigla que identifica o plano', () => {
    const { sigla, nome } = localidade.termos.plano
    expect(termos).toContainEqual(expect.objectContaining({ sigla, nome }))
    const explicadas = termos.map((termo) => termo.sigla)
    for (const parte of localidade.termos.rotuloDoPlano.split(' / ')) {
      expect(explicadas).toContain(parte)
    }
  })

  it('lista toda fonte citada, sem sobrar nenhuma', () => {
    const citadas = [...termos, ...canais].map(({ fonte }) => fonte)
    expect(new Set(fontes)).toEqual(new Set(citadas))
    expect(fontes).toHaveLength(new Set(citadas).size)
  })

  it('só abre endereço seguro', () => {
    for (const { site } of canais) if (site) expect(new URL(site).protocol).toBe('https:')
  })

  // Os textos explicam. Quem conclui se algo está certo ou errado não é o app (ADR 0003).
  it('nenhum texto da ajuda acusa a escola', () => {
    const { ajuda } = IDIOMAS['pt-BR'](localidade.termos)
    const textos = [...textosDe(termos), ...textosDe(canais), ...textosDe(ajuda)]
    const acusa = /descumpr|ilega|irregular|infra[çt]|infring|(escola|direção) (não|deixou|violou)/i
    expect(textos.filter((texto) => acusa.test(texto))).toEqual([])
    expect('A escola não cumpriu a lei').toMatch(acusa)
  })

  it('cita a fonte com endereço seguro e data', () => {
    expect(fontes).not.toEqual([])
    for (const { url, consultadaEm } of fontes) {
      expect(new URL(url).protocol).toBe('https:')
      expect(new Date(consultadaEm).toISOString().slice(0, 10)).toBe(consultadaEm)
    }
  })
})
