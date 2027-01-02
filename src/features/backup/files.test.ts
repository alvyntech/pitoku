import { beforeEach, expect, it, vi } from 'vitest'

import { share, pickFile, saveToFolder } from './files'

/** Um disco de mentira, com só o que o app usa do expo-file-system. */
const disk = vi.hoisted(() => ({
  files: new Map<string, Uint8Array>(),
  selected: null as null | { size: number; bytes: () => Promise<Uint8Array> },
  folder: null as null | string,
  cutAt: Infinity,
  noSpace: false,
  erases: true,
}))
const shareAsync = vi.hoisted(() => vi.fn())
vi.mock('expo-sharing', () => ({ shareAsync }))
vi.mock('expo-file-system', () => {
  class File {
    static pickFileAsync = async () => ({ result: disk.selected, canceled: !disk.selected })
    readonly uri: string
    constructor(folder: { uri: string }, name: string) {
      this.uri = `${folder.uri}/${name}`
    }
    write = async (bytes: Uint8Array) => {
      disk.files.set(this.uri, bytes.slice(0, disk.cutAt))
      if (disk.noSpace) throw new Error('sem espaço')
    }
    delete = () => {
      if (!disk.erases) throw new Error('não apagou')
      disk.files.delete(this.uri)
    }
    bytes = async () => disk.files.get(this.uri)!
  }
  class Directory {
    readonly uri: string
    static pickDirectoryAsync = async () => {
      if (!disk.folder) throw new Error('cancelado')
      return new Directory(disk.folder)
    }
    constructor(...parts: string[]) {
      this.uri = parts.join('/')
    }
    get exists() {
      return [...disk.files.keys()].some((uri) => uri.startsWith(this.uri))
    }
    delete = () => disk.files.clear()
    create = () => {}
    createFile = (name: string) => new File(this, name)
  }
  return { File, Directory, Paths: { cache: 'cache' } }
})

const BACKUP = new Uint8Array([1, 2, 3, 4])

beforeEach(() => {
  disk.files.clear()
  Object.assign(disk, {
    selected: null,
    folder: null,
    cutAt: Infinity,
    noSpace: false,
    erases: true,
  })
  shareAsync.mockReset()
})

it('giving up on selecting the file or the folder is not an error', async () => {
  expect(await pickFile()).toBeNull()
  expect(await saveToFolder(BACKUP, 'a.pitoku')).toBe(false)
})

it('does not read a file that is too large to be a backup', async () => {
  const bytes = vi.fn(async () => BACKUP)
  disk.selected = { size: 65 * 1024 * 1024, bytes }
  await expect(pickFile()).rejects.toMatchObject({ failure: 'not-a-backup' })
  expect(bytes).not.toHaveBeenCalled()

  disk.selected = { size: 4, bytes }
  expect(await pickFile()).toEqual(BACKUP)
})

it('shares the file and does not pile up the previous ones', async () => {
  await share(BACKUP, 'old.pitoku')
  await share(BACKUP, 'new.pitoku')
  expect([...disk.files.keys()]).toEqual(['cache/backups/new.pitoku'])
  expect(shareAsync.mock.lastCall?.[0]).toBe('cache/backups/new.pitoku')
})

it('saves to the folder, reports a file that was only half written and does not leave it there', async () => {
  disk.folder = 'card'
  expect(await saveToFolder(BACKUP, 'a.pitoku')).toBe(true)
  expect(disk.files.get('card/a.pitoku')).toEqual(BACKUP)

  disk.cutAt = 2
  await expect(saveToFolder(BACKUP, 'b.pitoku')).rejects.toThrow('incompleto')
  disk.noSpace = true
  await expect(saveToFolder(BACKUP, 'c.pitoku')).rejects.toThrow('sem espaço')
  expect([...disk.files.keys()]).toEqual(['card/a.pitoku'])

  disk.erases = false
  await expect(saveToFolder(BACKUP, 'd.pitoku')).rejects.toThrow('sem espaço')
})
