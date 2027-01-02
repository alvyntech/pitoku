import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { Platform } from '../../../tests/helpers/react-native'
import { PAGE, type SummaryPage } from '@/domain/summary-page'
import { pageHtml } from './pageHtml'
import { erasePdfs, sharePdf } from './pdf'

/** Um disco de mentira, com só o que este arquivo usa do expo-file-system. */
const disk = vi.hoisted(() => ({ files: new Set<string>(), locked: false }))
const printToFileAsync = vi.hoisted(() => vi.fn())
const shareAsync = vi.hoisted(() => vi.fn())
vi.mock('expo-print', () => ({ printToFileAsync }))
vi.mock('expo-sharing', () => ({ shareAsync }))
vi.mock('expo-file-system', () => {
  class File {
    constructor(public uri: string) {}
    rename(name: string) {
      disk.files.delete(this.uri)
      this.uri = this.uri.replace(/[^/]+$/, name)
      disk.files.add(this.uri)
    }
  }
  class Directory {
    readonly uri: string
    constructor(...parts: string[]) {
      this.uri = `${parts.join('/')}/`
    }
    get exists() {
      return [...disk.files].some((uri) => uri.startsWith(this.uri))
    }
    delete() {
      if (disk.locked) throw new Error('não apagou')
      for (const uri of disk.files) if (uri.startsWith(this.uri)) disk.files.delete(uri)
    }
  }
  return { File, Directory, Paths: { cache: 'cache' } }
})

const SUMMARY_PAGE: SummaryPage = {
  title: 'Reunião',
  subtitle: ['Léo'],
  sections: [],
  omitted: 0,
  truncated: 0,
  notice: null,
  signature: 'Registro da família',
}
const NAME = 'cache/Print/resumo.pdf'
const share = () => sharePdf(SUMMARY_PAGE, 'resumo.pdf')
const saved = () => [...disk.files]

beforeEach(() => {
  vi.useFakeTimers()
  Platform.OS = 'ios'
  disk.files.clear()
  disk.locked = false
  let last = 0
  printToFileAsync.mockReset().mockImplementation(async () => {
    const uri = `cache/Print/${++last}.pdf`
    disk.files.add(uri)
    return { uri, numberOfPages: 1 }
  })
  shareAsync.mockReset().mockResolvedValue(undefined)
})
afterEach(() => {
  erasePdfs()
  vi.useRealTimers()
})

it('generates an A4 with the page of the preview and the text at the size of the paper', async () => {
  await share()
  expect(printToFileAsync).toHaveBeenCalledExactlyOnceWith({
    html: pageHtml(SUMMARY_PAGE),
    width: PAGE.width,
    height: PAGE.height,
    textZoom: 100,
  })
})

it('shares with the given name, and the file is removed when the sheet closes', async () => {
  let during: string[] = []
  shareAsync.mockImplementation(async () => {
    during = saved()
  })
  await share()
  expect(shareAsync.mock.lastCall?.[0]).toBe(NAME)
  expect(during).toEqual([NAME])
  expect(saved()).toEqual([])
})

it('on Android, waits one minute: the other app may be reading', async () => {
  Platform.OS = 'android'
  await share()
  vi.advanceTimersByTime(59_000)
  expect(saved()).toEqual([NAME])
  vi.advanceTimersByTime(1_000)
  expect(saved()).toEqual([])
})

it('on Android, the time limit of one PDF does not erase the next one too early', async () => {
  Platform.OS = 'android'
  await share()
  vi.advanceTimersByTime(50_000)
  await share()
  expect(saved()).toEqual([NAME])
  vi.advanceTimersByTime(50_000)
  expect(saved()).toEqual([NAME])
  vi.advanceTimersByTime(10_000)
  expect(saved()).toEqual([])
})

it.each(['ios', 'android'] as const)(
  'on %s, if sharing fails, the file is removed at once',
  async (os) => {
    Platform.OS = os
    shareAsync.mockRejectedValue(new Error('sem app'))
    await expect(share()).rejects.toThrow('sem app')
    expect(saved()).toEqual([])
  },
)

it('if generating fails midway, what was already written is removed too', async () => {
  printToFileAsync.mockImplementation(async () => {
    disk.files.add('cache/Print/pela-metade.pdf')
    throw new Error('sem espaço')
  })
  await expect(share()).rejects.toThrow('sem espaço')
  expect(shareAsync).not.toHaveBeenCalled()
  expect(saved()).toEqual([])
})

it('when the app opens, clears what was left, and does not complain if it cannot', () => {
  disk.files.add(NAME).add('cache/backups/a.pitoku')
  disk.locked = true
  expect(erasePdfs).not.toThrow()
  disk.locked = false
  erasePdfs()
  expect(saved()).toEqual(['cache/backups/a.pitoku'])
})
