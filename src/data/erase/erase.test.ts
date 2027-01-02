import { describe, expect, it } from 'vitest'

import { requestErase, finishErase, type EraseDeps } from './erase'

const ALL = { key: true, database: true, tempFiles: true }
type Step = keyof EraseDeps

/** Um aparelho de mentira, em que cada passo pode falhar ou ser o último antes de o app fechar. */
class FakeDevice {
  marker = false
  open = true
  saved = { ...ALL }
  done: Step[] = []
  fail = new Set<Step>()
  closesBefore: Step | null = null
  /** O passo que faz o trabalho, mas o app fecha antes de saber. */
  closesAfter: Step | null = null

  private step(name: Step, action: () => void) {
    return () => {
      // Uma promessa que nunca termina: é o que o código vê quando o sistema encerra o app.
      const closed = new Promise<void>(() => {})
      if (this.closesBefore === name) return closed
      this.done.push(name)
      if (this.fail.has(name)) return Promise.reject(new Error(name))
      action()
      return this.closesAfter === name ? closed : Promise.resolve()
    }
  }

  deps: EraseDeps = {
    isMarked: async () => this.marker,
    mark: this.step('mark', () => (this.marker = true)),
    unmark: this.step('unmark', () => (this.marker = false)),
    closeDatabase: this.step('closeDatabase', () => (this.open = false)),
    eraseKey: this.step('eraseKey', () => (this.saved.key = false)),
    eraseDatabase: this.step('eraseDatabase', () => {
      if (this.open) throw new Error('ainda aberto')
      this.saved.database = false
    }),
    eraseTempFiles: this.step('eraseTempFiles', () => (this.saved.tempFiles = false)),
  }

  /** O app abre de novo: a memória se foi, e o que está no aparelho continua. */
  reopen() {
    this.open = false
    this.done = []
    this.fail.clear()
    this.closesBefore = null
    this.closesAfter = null
  }

  async eraseUntilClosed() {
    const erase = async () => {
      await requestErase(this.deps)
      await finishErase(this.deps)
    }
    await Promise.race([erase(), new Promise((resolve) => setTimeout(resolve, 5))])
  }
}

const EMPTY = { key: false, database: false, tempFiles: false }
const STEPS = ['closeDatabase', 'eraseKey', 'eraseDatabase', 'eraseTempFiles', 'unmark'] as const

it('marks first, removes the key before the database and only unmarks at the end', async () => {
  const device = new FakeDevice()
  await requestErase(device.deps)
  expect(await finishErase(device.deps)).toBe('erased')
  expect(device.done).toEqual(['mark', ...STEPS])
  expect(device.saved).toEqual(EMPTY)
  expect(device.marker).toBe(false)
})

it('without a request, touches nothing', async () => {
  const device = new FakeDevice()
  expect(await finishErase(device.deps)).toBe('not-requested')
  expect(device.done).toEqual([])
  expect(device.saved).toEqual(ALL)
})

it('if the marker is not saved, it says so and erases nothing, not even on the next opening', async () => {
  const device = new FakeDevice()
  device.fail.add('mark')
  await expect(requestErase(device.deps)).rejects.toThrow()
  device.reopen()
  expect(await finishErase(device.deps)).toBe('not-requested')
  expect(device.saved).toEqual(ALL)
})

it('creating the marker can fail silently: what is on the device counts', async () => {
  const device = new FakeDevice()
  device.deps.mark = async () => undefined
  await expect(requestErase(device.deps)).rejects.toThrow()
  expect(device.saved).toEqual(ALL)
})

describe.each(STEPS)('at step %s', (step) => {
  it.each(['closesBefore', 'closesAfter'] as const)(
    'if the app closes (%s), it finishes on the next opening',
    async (when) => {
      const device = new FakeDevice()
      device[when] = step
      await device.eraseUntilClosed()
      device.reopen()
      // Se só faltava saber que a marca saiu, já não há pedido.
      expect(await finishErase(device.deps)).not.toBe('leftover')
      expect(device.saved).toEqual(EMPTY)
      expect(device.marker).toBe(false)
    },
  )

  it('if it fails, it tries the others, says that something is left over and allows another attempt', async () => {
    const device = new FakeDevice()
    device.fail.add(step)
    await requestErase(device.deps)
    expect(await finishErase(device.deps)).toBe('leftover')
    expect(device.marker).toBe(true)
    expect(device.done).toContain('eraseTempFiles')

    device.fail.clear()
    expect(await finishErase(device.deps)).toBe('erased')
    expect(device.saved).toEqual(EMPTY)
    expect(device.marker).toBe(false)
  })
})
