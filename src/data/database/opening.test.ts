import { describe, expect, it } from 'vitest'

import {
  openEncryptedDatabase,
  decideStep,
  canStartOver,
  type FileState,
  type OpenFailure,
  type DatabaseDeps,
} from './opening'

interface FakeFile {
  key: string
  encrypted: boolean
  entries: string[]
}

/** A fake device: what is in the secure store and what is on disk. */
class FakeDevice {
  key: string | null = null
  file: FakeFile | null = null
  secureStoreLoadFails = false
  secureStoreSaveFails = false
  secureStoreIgnoresWrite = false
  cipherVersion: string | null = '4.9.0 community'
  keyIgnored = false
  diskFull = false
  migration: 'ready' | 'newer' | 'failure' = 'ready'
  openConnections = 0
  generatedKeys = 0

  deps(): DatabaseDeps<FakeFile> {
    return {
      cipherVersion: async () => this.cipherVersion,
      loadKey: async () => {
        if (this.secureStoreLoadFails) throw new Error('secure store')
        return this.key
      },
      saveKey: async (key) => {
        if (this.secureStoreSaveFails) throw new Error('secure store')
        if (!this.secureStoreIgnoresWrite) this.key = key
      },
      generateKey: async () => (++this.generatedKeys).toString(16).padStart(64, '0'),
      fileState: async (): Promise<FileState> => {
        if (!this.file) return 'missing'
        return this.file.encrypted ? 'encrypted' : 'unencrypted'
      },
      createDatabase: async (key) => {
        if (this.diskFull) throw new Error('disk full')
        this.file = { key, encrypted: !this.keyIgnored, entries: [] }
      },
      openDatabase: async (key) => {
        if (this.file?.key !== key) throw new Error(`file is not a database: ${key}`)
        this.openConnections++
        return this.file
      },
      migrateDatabase: async () => {
        if (this.migration === 'failure') throw new Error('migration')
        return this.migration
      },
      closeDatabase: async () => {
        this.openConnections--
      },
    }
  }

  open = () => openEncryptedDatabase(this.deps())

  snapshot = () => structuredClone({ key: this.key, file: this.file })
}

async function deviceWithDiary() {
  const device = new FakeDevice()
  const opening = await device.open()
  if (opening.type !== 'open') throw new Error('did not open')
  opening.database.entries.push('Dia completo, 02/03')
  return device
}

async function entries(device: FakeDevice) {
  const opening = await device.open()
  if (opening.type === 'failure') throw new Error(opening.failure)
  return opening.database.entries
}

/** The opening fails with this reason, and what was on the device stays the same. */
async function expectUntouchedFailure(device: FakeDevice, failure: OpenFailure) {
  const before = device.snapshot()
  expect(await device.open()).toEqual({ type: 'failure', failure })
  expect(device.snapshot()).toEqual(before)
}

describe('decideStep', () => {
  it.each([
    [false, 'missing', 'create-key-and-database'],
    [true, 'missing', 'create-database'],
    [true, 'encrypted', 'open'],
    [false, 'encrypted', 'missing-key'],
    [true, 'unencrypted', 'readable-file'],
    [false, 'unencrypted', 'readable-file'],
  ] as const)('with key: %s, file: %s, the step is %s', (hasKey, file, step) => {
    expect(decideStep(hasKey, file)).toBe(step)
  })
})

describe('normal use', () => {
  it('creates the key and the database the first time', async () => {
    const device = new FakeDevice()
    expect((await device.open()).type).toBe('open')
    expect(device.key).toMatch(/^[0-9a-f]{64}$/)
    expect(device.file?.key).toBe(device.key)
  })

  it('uses the same key the next times', async () => {
    const device = await deviceWithDiary()
    expect(await entries(device)).toEqual(['Dia completo, 02/03'])
    expect(device.generatedKeys).toBe(1)
  })
})

describe('reinstalling, restoring and changing devices', () => {
  it('reinstalling on iPhone: the key stayed, and the diary starts empty with it', async () => {
    const device = await deviceWithDiary()
    const key = device.key
    device.file = null
    expect(await entries(device)).toEqual([])
    expect(device.key).toBe(key)
  })

  it('reinstalling on Android: nothing stayed, and the diary starts empty with another key', async () => {
    const device = await deviceWithDiary()
    const key = device.key
    device.file = null
    device.key = null
    expect(await entries(device)).toEqual([])
    expect(device.key).not.toBe(key)
  })

  it('new device, without the database in the backup: the diary starts empty', async () => {
    expect(await entries(new FakeDevice())).toEqual([])
  })

  it('new device that received the database without the key: explains and does not create another', async () => {
    const newDevice = new FakeDevice()
    newDevice.file = (await deviceWithDiary()).file
    await expectUntouchedFailure(newDevice, 'missing-key')
    expect(newDevice.generatedKeys).toBe(0)
  })

  it('device with another key that received the database: explains and does not replace the key', async () => {
    const otherDevice = new FakeDevice()
    otherDevice.key = 'f'.repeat(64)
    otherDevice.file = (await deviceWithDiary()).file
    await expectUntouchedFailure(otherDevice, 'unreadable-database')
  })
})

it('if the database cannot be created, it explains and uses the same key the next time', async () => {
  const device = new FakeDevice()
  device.diskFull = true
  expect(await device.open()).toEqual({ type: 'failure', failure: 'unreadable-database' })
  device.diskFull = false
  expect(await entries(device)).toEqual([])
  expect(device.generatedKeys).toBe(1)
})

describe('secure store unavailable', () => {
  it('does not mistake a read error for a missing key, and opens when the secure store comes back', async () => {
    const device = await deviceWithDiary()
    device.secureStoreLoadFails = true
    await expectUntouchedFailure(device, 'secure-store-unavailable')
    device.secureStoreLoadFails = false
    expect(await entries(device)).toEqual(['Dia completo, 02/03'])
  })

  it('on first use, creates nothing', async () => {
    const device = new FakeDevice()
    device.secureStoreLoadFails = true
    await expectUntouchedFailure(device, 'secure-store-unavailable')
  })

  it.each(['secureStoreSaveFails', 'secureStoreIgnoresWrite'] as const)(
    'does not create the database if the key was not saved (%s)',
    async (fault) => {
      const device = new FakeDevice()
      device[fault] = true
      await expectUntouchedFailure(device, 'secure-store-unavailable')
    },
  )
})

describe('without encryption', () => {
  it.each([null, ''])(
    'without SQLCipher (%j), creates neither key nor database',
    async (version) => {
      const device = new FakeDevice()
      device.cipherVersion = version
      await expectUntouchedFailure(device, 'unencrypted')
    },
  )

  it('without SQLCipher, does not touch a diary that already exists', async () => {
    const device = await deviceWithDiary()
    device.cipherVersion = null
    await expectUntouchedFailure(device, 'unencrypted')
  })

  it('rejects the new database if the file came out readable', async () => {
    const device = new FakeDevice()
    device.keyIgnored = true
    expect(await device.open()).toEqual({ type: 'failure', failure: 'unencrypted' })
  })

  it('rejects a readable database that was already on the device', async () => {
    const device = await deviceWithDiary()
    device.file!.encrypted = false
    await expectUntouchedFailure(device, 'readable-file')
  })
})

describe('migrations', () => {
  it.each([
    ['failure', 'update-failed'],
    ['newer', 'newer-database'],
  ] as const)(
    'with %s, explains, closes the database and touches nothing',
    async (migration, failure) => {
      const device = await deviceWithDiary()
      device.migration = migration
      device.openConnections = 0
      await expectUntouchedFailure(device, failure)
      expect(device.openConnections).toBe(0)

      device.migration = 'ready'
      expect(await entries(device)).toEqual(['Dia completo, 02/03'])
    },
  )
})

it('a key with a wrong format is neither used nor replaced', async () => {
  const device = await deviceWithDiary()
  device.key = "'; --"
  await expectUntouchedFailure(device, 'unreadable-database')
})

it('only offers to erase what does not open when waiting or updating the app does not solve it', () => {
  const failures: OpenFailure[] = [
    'unencrypted',
    'readable-file',
    'secure-store-unavailable',
    'missing-key',
    'unreadable-database',
    'update-failed',
    'newer-database',
    'erase-incomplete',
  ]
  expect(failures.filter(canStartOver)).toEqual([
    'readable-file',
    'missing-key',
    'unreadable-database',
  ])
})
