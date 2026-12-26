import { describe, expect, it } from 'vitest'
import { LOCALIDADE_PADRAO, LOCALIDADES } from '.'

function textosDe(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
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

  it('explica a sigla do plano', () => {
    const { sigla, nome } = localidade.termos.plano
    expect(localidade.ajuda.siglas).toContainEqual(expect.objectContaining({ sigla, nome }))
  })

  it('cita a fonte com endereço seguro e data', () => {
    expect(localidade.ajuda.fontes).not.toEqual([])
    for (const { url, consultadaEm } of localidade.ajuda.fontes) {
      expect(new URL(url).protocol).toBe('https:')
      expect(new Date(consultadaEm).toISOString().slice(0, 10)).toBe(consultadaEm)
    }
  })
})
