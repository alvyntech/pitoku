import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { Platform } from '../../../tests/apoio/react-native'
import { FOLHA, type PaginaDoResumo } from '@/domain/pagina-do-resumo'
import { htmlDaFolha } from './htmlDaFolha'
import { apagarPdfs, compartilharPdf } from './pdf'

/** Um disco de mentira, com só o que este arquivo usa do expo-file-system. */
const disco = vi.hoisted(() => ({ arquivos: new Set<string>(), preso: false }))
const printToFileAsync = vi.hoisted(() => vi.fn())
const shareAsync = vi.hoisted(() => vi.fn())
vi.mock('expo-print', () => ({ printToFileAsync }))
vi.mock('expo-sharing', () => ({ shareAsync }))
vi.mock('expo-file-system', () => {
  class File {
    constructor(public uri: string) {}
    rename(nome: string) {
      disco.arquivos.delete(this.uri)
      this.uri = this.uri.replace(/[^/]+$/, nome)
      disco.arquivos.add(this.uri)
    }
  }
  class Directory {
    readonly uri: string
    constructor(...partes: string[]) {
      this.uri = `${partes.join('/')}/`
    }
    get exists() {
      return [...disco.arquivos].some((uri) => uri.startsWith(this.uri))
    }
    delete() {
      if (disco.preso) throw new Error('não apagou')
      for (const uri of disco.arquivos) if (uri.startsWith(this.uri)) disco.arquivos.delete(uri)
    }
  }
  return { File, Directory, Paths: { cache: 'cache' } }
})

const PAGINA: PaginaDoResumo = {
  titulo: 'Reunião',
  subtitulo: ['Léo'],
  secoes: [],
  fora: 0,
  emParte: 0,
  aviso: null,
  assinatura: 'Registro da família',
}
const NOME = 'cache/Print/resumo.pdf'
const compartilhar = () => compartilharPdf(PAGINA, 'resumo.pdf')
const guardados = () => [...disco.arquivos]

beforeEach(() => {
  vi.useFakeTimers()
  Platform.OS = 'ios'
  disco.arquivos.clear()
  disco.preso = false
  let ultimo = 0
  printToFileAsync.mockReset().mockImplementation(async () => {
    const uri = `cache/Print/${++ultimo}.pdf`
    disco.arquivos.add(uri)
    return { uri, numberOfPages: 1 }
  })
  shareAsync.mockReset().mockResolvedValue(undefined)
})
afterEach(() => {
  apagarPdfs()
  vi.useRealTimers()
})

it('gera um A4 com a página da prévia e a letra no tamanho do papel', async () => {
  await compartilhar()
  expect(printToFileAsync).toHaveBeenCalledExactlyOnceWith({
    html: htmlDaFolha(PAGINA),
    width: FOLHA.largura,
    height: FOLHA.altura,
    textZoom: 100,
  })
})

it('compartilha com o nome dado, e o arquivo sai quando a folha fecha', async () => {
  let durante: string[] = []
  shareAsync.mockImplementation(async () => {
    durante = guardados()
  })
  await compartilhar()
  expect(shareAsync.mock.lastCall?.[0]).toBe(NOME)
  expect(durante).toEqual([NOME])
  expect(guardados()).toEqual([])
})

it('no Android, espera um minuto: o outro app pode estar lendo', async () => {
  Platform.OS = 'android'
  await compartilhar()
  vi.advanceTimersByTime(59_000)
  expect(guardados()).toEqual([NOME])
  vi.advanceTimersByTime(1_000)
  expect(guardados()).toEqual([])
})

it('no Android, o prazo de um PDF não apaga o seguinte antes da hora', async () => {
  Platform.OS = 'android'
  await compartilhar()
  vi.advanceTimersByTime(50_000)
  await compartilhar()
  expect(guardados()).toEqual([NOME])
  vi.advanceTimersByTime(50_000)
  expect(guardados()).toEqual([NOME])
  vi.advanceTimersByTime(10_000)
  expect(guardados()).toEqual([])
})

it.each(['ios', 'android'] as const)(
  'em %s, se compartilhar falhar, o arquivo sai na hora',
  async (os) => {
    Platform.OS = os
    shareAsync.mockRejectedValue(new Error('sem app'))
    await expect(compartilhar()).rejects.toThrow('sem app')
    expect(guardados()).toEqual([])
  },
)

it('se gerar falhar no meio, o que já foi escrito também sai', async () => {
  printToFileAsync.mockImplementation(async () => {
    disco.arquivos.add('cache/Print/pela-metade.pdf')
    throw new Error('sem espaço')
  })
  await expect(compartilhar()).rejects.toThrow('sem espaço')
  expect(shareAsync).not.toHaveBeenCalled()
  expect(guardados()).toEqual([])
})

it('ao abrir o app, tira o que sobrou, e não reclama se não der', () => {
  disco.arquivos.add(NOME).add('cache/copias/a.pitoku')
  disco.preso = true
  expect(apagarPdfs).not.toThrow()
  disco.preso = false
  apagarPdfs()
  expect(guardados()).toEqual(['cache/copias/a.pitoku'])
})
