import { beforeEach, expect, it, vi } from 'vitest'

import { compartilhar, escolherArquivo, salvarEmPasta } from './arquivos'

/** Um disco de mentira, com só o que o app usa do expo-file-system. */
const disco = vi.hoisted(() => ({
  arquivos: new Map<string, Uint8Array>(),
  escolhido: null as null | { size: number; bytes: () => Promise<Uint8Array> },
  pasta: null as null | string,
  cortarEm: Infinity,
  semEspaco: false,
  apaga: true,
}))
const shareAsync = vi.hoisted(() => vi.fn())
vi.mock('expo-sharing', () => ({ shareAsync }))
vi.mock('expo-file-system', () => {
  class File {
    static pickFileAsync = async () => ({ result: disco.escolhido, canceled: !disco.escolhido })
    readonly uri: string
    constructor(pasta: { uri: string }, nome: string) {
      this.uri = `${pasta.uri}/${nome}`
    }
    write = async (bytes: Uint8Array) => {
      disco.arquivos.set(this.uri, bytes.slice(0, disco.cortarEm))
      if (disco.semEspaco) throw new Error('sem espaço')
    }
    delete = () => {
      if (!disco.apaga) throw new Error('não apagou')
      disco.arquivos.delete(this.uri)
    }
    bytes = async () => disco.arquivos.get(this.uri)!
  }
  class Directory {
    readonly uri: string
    static pickDirectoryAsync = async () => {
      if (!disco.pasta) throw new Error('cancelado')
      return new Directory(disco.pasta)
    }
    constructor(...partes: string[]) {
      this.uri = partes.join('/')
    }
    get exists() {
      return [...disco.arquivos.keys()].some((uri) => uri.startsWith(this.uri))
    }
    delete = () => disco.arquivos.clear()
    create = () => {}
    createFile = (nome: string) => new File(this, nome)
  }
  return { File, Directory, Paths: { cache: 'cache' } }
})

const COPIA = new Uint8Array([1, 2, 3, 4])

beforeEach(() => {
  disco.arquivos.clear()
  Object.assign(disco, {
    escolhido: null,
    pasta: null,
    cortarEm: Infinity,
    semEspaco: false,
    apaga: true,
  })
  shareAsync.mockReset()
})

it('desistir de escolher o arquivo ou a pasta não é um erro', async () => {
  expect(await escolherArquivo()).toBeNull()
  expect(await salvarEmPasta(COPIA, 'a.pitoku')).toBe(false)
})

it('não lê um arquivo grande demais para ser uma cópia', async () => {
  const bytes = vi.fn(async () => COPIA)
  disco.escolhido = { size: 65 * 1024 * 1024, bytes }
  await expect(escolherArquivo()).rejects.toMatchObject({ failure: 'not-a-backup' })
  expect(bytes).not.toHaveBeenCalled()

  disco.escolhido = { size: 4, bytes }
  expect(await escolherArquivo()).toEqual(COPIA)
})

it('compartilha o arquivo e não acumula os anteriores', async () => {
  await compartilhar(COPIA, 'antiga.pitoku')
  await compartilhar(COPIA, 'nova.pitoku')
  expect([...disco.arquivos.keys()]).toEqual(['cache/copias/nova.pitoku'])
  expect(shareAsync.mock.lastCall?.[0]).toBe('cache/copias/nova.pitoku')
})

it('salva na pasta, acusa um arquivo que ficou pela metade e não o deixa lá', async () => {
  disco.pasta = 'cartao'
  expect(await salvarEmPasta(COPIA, 'a.pitoku')).toBe(true)
  expect(disco.arquivos.get('cartao/a.pitoku')).toEqual(COPIA)

  disco.cortarEm = 2
  await expect(salvarEmPasta(COPIA, 'b.pitoku')).rejects.toThrow('incompleto')
  disco.semEspaco = true
  await expect(salvarEmPasta(COPIA, 'c.pitoku')).rejects.toThrow('sem espaço')
  expect([...disco.arquivos.keys()]).toEqual(['cartao/a.pitoku'])

  disco.apaga = false
  await expect(salvarEmPasta(COPIA, 'd.pitoku')).rejects.toThrow('sem espaço')
})
