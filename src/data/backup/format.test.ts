import { createDecipheriv, scryptSync } from 'node:crypto'
import { expect, it } from 'vitest'

import { testConnection } from '../database/test-connection'
import { openBackup } from './backup'
import { writeHeader, parseHeader } from './format'

/**
 * A fictional backup in format 1, with the database at version 1. Once the first family is invited, do
 * not change or regenerate it: it stands for the backups families have saved, and every new app version
 * must open it.
 */
const FORMAT_1_BACKUP = Buffer.from(
  `
  UElUT0tVARAIAh1BLlMuZnvZ68S6RWlQS5CjLdZgwADzupZ41Z4AAAQlW8oJIJMgi0DLXAuqYPP7wSVcmhi5Jf1IKLXPSCn8pWLV
  fa6JvvooeP1+E9227ADKiB/u/cWpYOtFZDx3a7raHLY1ailWFJ5Dmj6IbSHgMN4LdExZ815T/zBBZR0xleJu3wCR1PmHYP4UirbO
  rTnK6yMUbx26rh2JdjKaHFYB/1p5B0Eykk2CLXyKYda4F5PJk2/lOAXRYfdr/8RmBIoXGk3DbQm4+nBR2vRAjC6fRxUqgbWMLtib
  KuDE+HZMQQ0OVHMHYCThoDSHx6dmDMwLAQzig1M2VkveTxJtaZKJts1lcZsTCRQJK+X9qNDLCyWlQ+y2d7XDZiZfVxA5cG5RXuKo
  uqHqb4BEDnoq/8ciLZilk0Snu7y7tVuJRDX7GZhWAxn0AMz1VvBbdHNWbfJg80vlZc2lSLZkW+zt/dkSqcqfHAIWFUbk6x6Ktpku
  o7RT6I4xut+atvKWofrP4IKDoHXo9k5cAjjvnjxhZepzxOzp5Z28OY+s9t843P7u6SKAxno2y73ypHlafdwq7OUwjupwpdAiWbDK
  AFFS17lzcal95cc0NOjadkj+1hHPCQQ2yvr9OyesBJ6rC4URnbZNdM8hPEe+I2ZTdOyjZ25zbRrA88mYs/mAr7+DombfZMfSy6KP
  xq3L2VwOdeNZnP5jYWkpie29tDqYVe6U1m0u47ZpCecHgmnIEV0jZRbwj4+QYZragxyCa4/2PZaYrN5O0ii1r9kwZEtM8/pAsy3E
  U46g4wVzLtuxwK25gsC/QMwR5FCX127amQMsWl2Qu1zubRZ4yeZKSraVeN0GPOeWXfLVaTtX4CQwCKjmSWlmI1yEvg1DPB39jgIF
  cbuJw/sPfoO9ZN6qSVE05rQk2Ooe/RYwrzEqbLNyPWkpo4R7j5aJpmRLeLbW84kQ28Ibv2CVbnh6FHMV0jP9isy1l0IgeUPo06ah
  I/FTLavXf3BI9YryhXSGGRM5oO6cNNEgqwUgWu3KSgp5ne/NRo76SyKO3ruxi0dB1AqL+l3MG2kNGozoFC4qiimF0Cf1T98/XGQm
  yhf9UCFKZb5KeUb32LhR2Ewoqg6hs5ZLVOZPZWV/srxkKcvBYx2fvwJSx/WIFUdmzQPftMKzwFQ5MLiRAyY9ethcZ5MdMYYdCtCP
  DbjIZMs1mDzN7b8NZ4XUZTtNcNelAzo/vRhEaeBllU1TPIjEEkf4WzEv/Lvots+kRQTm3QJB4KTiAigdVSPyPfqE2OBFfAQW71gc
  d8/O12asAvn7YVBkKVqK4pLs/7+bjyc7NOBUuCY3T0ojnbDsOEGY2UScTaB5y2WWMNTI9ALm98lA8E322UC3WJZnBoExblE+WvUu
  WesDEyE1TisvNJaj+GuwZHB+umoe1SKuw7d1UzTxl91J7B4WcgKAupu2UnZAqOsRNzFWmtZIrLngw4Tcz5aQHZ9aHFt4
`,
  'base64',
)
const PASSWORD = 'maçã no telhado'

it('a backup saved in format 1 still opens', async () => {
  const { createdAt, summary, tables } = await openBackup(
    new Uint8Array(FORMAT_1_BACKUP),
    PASSWORD,
    async () => testConnection(),
  )
  expect(createdAt).toBe('2026-03-10T15:00:00.000Z')
  expect(summary).toEqual({ nickname: 'Léo', entries: 1, goals: 1, supports: 1 })
  expect(tables.entry).toMatchObject([
    { type: 'worked', date: '2026-03-03', note: 'Com o roteiro, começou logo.' },
  ])
  expect(tables.entry_version).toHaveLength(1)
  expect(tables.weekly_review).toMatchObject([{ week: '2026-03-02', answer: 'partly' }])
})

// Reads the file using only what ADR 0008 describes, without the app code.
it('the file follows the described format, and the header is part of what is checked', () => {
  const file = FORMAT_1_BACKUP
  expect(file.toString('latin1', 0, 6)).toBe('PITOKU')
  expect([...file.subarray(6, 10)]).toEqual([1, 16, 8, 2])
  expect(file.readUInt32BE(38)).toBe(file.length - 42 - 16)

  const key = scryptSync(PASSWORD.normalize('NFKC'), file.subarray(10, 26), 32, {
    ...{ N: 2 ** 16, r: 8, p: 2, maxmem: 2 ** 28 },
  })
  const decrypt = (header: Buffer) => {
    const cipher = createDecipheriv('aes-256-gcm', key, file.subarray(26, 38))
    cipher.setAAD(header)
    cipher.setAuthTag(file.subarray(-16))
    return cipher.update(file.subarray(42, -16), undefined, 'utf8') + cipher.final('utf8')
  }
  expect(JSON.parse(decrypt(file.subarray(0, 42)))).toMatchObject({ version: 1 })
  expect(() => decrypt(Buffer.alloc(42))).toThrow()
})

it('parses the header it wrote, even from a piece of a larger file', () => {
  const header = {
    cost: { log2N: 15, r: 8, p: 3 },
    salt: new Uint8Array(16).fill(7),
    iv: new Uint8Array(12).fill(9),
    size: 300,
  }
  const largest = new Uint8Array(5 + 42 + 300 + 16)
  largest.set(writeHeader(header), 5)
  expect(parseHeader(largest.subarray(5))).toEqual(header)
})
