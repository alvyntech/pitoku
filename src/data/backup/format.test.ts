import { createDecipheriv, scryptSync } from 'node:crypto'
import { expect, it } from 'vitest'

import { conexaoDeTeste } from '../database/test-connection'
import { abrirCopia } from './backup'
import { escreverCabecalho, lerCabecalho } from './format'

/**
 * Uma cópia fictícia no formato 1, com o banco na versão 1. Não mude nem gere de novo: é como as cópias
 * que as famílias já guardaram, e todo app novo precisa abri-la.
 */
const COPIA_DO_FORMATO_1 = Buffer.from(
  `
  UElUT0tVARAIAh1BLlMuZnvZ68S6RWlQS5CjLdZgwADzupZ41Z4AAARAW8oJIJMgg0CHRAC3brLq2iFZjziwRrNIIKfPTjb6u3/X
  YMuI3/Etcvd+GcO28gCgmmnupYa/ZOVIcm1vKuOICbY8ZSwYS+cC4yzOJn/gY5hPIUNE8xMB9DVLahxywqUAJouyNXzKI7xZsqHc
  qjOEsGkad1fz6xiJe3HMV1ASuRN5XhE1gRvLa0CZfJXmWv6czHvyKgTMYvES/sJxBYp5G0jXbQmykGICt+hSsWODdhsyt6vaJp6D
  S7mP9T9cWQNFQCxaJGGvtQ6cxewwccwLDgfixhVvAhGGT1wqQYOC/YVnVJMWQBZIK/v9qoyIHSStFaXmfajEMHkPexI7eWxwVuKu
  urPqNdAXWjNy+8ZjadOyhFHw6Pr281nZG2SjXp97CwyyVbGiC+BXe3FVcvV9l0n9bs3BQ7NuRezn/bMe5KeDZFMeOBqp+BrH5a13
  u4ZM6N138YGV7LSXsKiRrZSPvnbe83UXXDi82Hg0avdznKvl9MfydP/5oOg+2vSn7STTxXIpnPC85ycbdMct/Ohk1b4zpYlgEPPd
  F1xs0qIOLuZt79cwKerfdkn9rxHKZwUzyvr9LyesGvS5RoIfwpwEM9YoM3G/J39lYv7sPFtpI0uP2MLVoP2wr7T+8SCUOsiIjaOe
  k+SMwRtZNr8IjPJsY2o2j/KvqzXJCb/PkW1pquR2G+ESzCrIHGF9Mx/n2YC0b4LznVmCfNm+cN3G2pFOl27n55Q/aQodjr8G4XKU
  XIPhjU47LpXq2ay2icDkDcoT8VuXwW7JlwUiHQOQpU64Ok8p2PFYS6SLbJ5Ze6+EVPK6JDgY+2VgXf7AT3YpYFyVvhRDlsj91wIK
  cbGDLn5MKdG+Z9znXR1tqKhpiuwavkIwvzFkev9qNGxqo9Z6j4iW1SlWY+aN7qMa2JxY6juSb314X3NOhWq+is2klU8qQm7izvT0
  PvBeY73FICdK4JbwnkWLFFVi3eKVO9hs8ksvBKrKTgB0rdHQAJbiW3vYxaWjlEgTljfbqwijTj4fEIDqFCxGhWTr0TSgdZp4Hwtg
  lVW+F34Ud94zfzmynugOnUw/80nswMJLSOFccxgsjeV8YsaHdAvU9w0EirfeAkx1hkqJvfHO3Ulrb8baXVcrL5sMb5kXGcFEMp3J
  Vu7WZMt7vW6aga8BFpeQJ3kVSZHVfTQN8AhAQacD61VMcdeR49a6HiJuo+/bur/aSzar2whxp8KcGgUHVCodxreSkO1EdQ5U71gK
  RZjQ1CaVfLOueld7CgOinNO+8KSZhmc7NK1bpD4yDXFd1+X/K16kyRycTehyzmWTeeyl7T+tuc5b+334vwSlQZVyRa9nVVASFKYX
  H80JYjBTAiNhdJicsnmrc2V1l38jk0Suy9tlDH3sl6xaoWgLZVnc/sT0Azwfx74mN3Yp1ZsX95bzEM1HKV951647Uat8apbOhlxw
  IdXSXQAWmZdYR/PDcet5+v7AQcdF
`,
  'base64',
)
const SENHA = 'maçã no telhado'

it('uma cópia guardada no formato 1 ainda abre', async () => {
  const { criadaEm, resumo, tabelas } = await abrirCopia(
    new Uint8Array(COPIA_DO_FORMATO_1),
    SENHA,
    async () => conexaoDeTeste(),
  )
  expect(criadaEm).toBe('2026-03-10T15:00:00.000Z')
  expect(resumo).toEqual({ nickname: 'Léo', entries: 1, goals: 1, supports: 1 })
  expect(tabelas.registro).toMatchObject([
    { tipo: 'worked', data: '2026-03-03', nota: 'Com o roteiro, começou logo.' },
  ])
  expect(tabelas.registro_versao).toHaveLength(1)
  expect(tabelas.revisao_semanal).toMatchObject([{ semana: '2026-03-02', resposta: 'partly' }])
})

// Lê o arquivo só com o que está escrito no ADR 0008, sem usar o código do app.
it('o arquivo segue o formato descrito, e o cabeçalho faz parte do que é conferido', () => {
  const arquivo = COPIA_DO_FORMATO_1
  expect(arquivo.toString('latin1', 0, 6)).toBe('PITOKU')
  expect([...arquivo.subarray(6, 10)]).toEqual([1, 16, 8, 2])
  expect(arquivo.readUInt32BE(38)).toBe(arquivo.length - 42 - 16)

  const chave = scryptSync(SENHA.normalize('NFKC'), arquivo.subarray(10, 26), 32, {
    ...{ N: 2 ** 16, r: 8, p: 2, maxmem: 2 ** 28 },
  })
  const decifrar = (cabecalho: Buffer) => {
    const cifra = createDecipheriv('aes-256-gcm', chave, arquivo.subarray(26, 38))
    cifra.setAAD(cabecalho)
    cifra.setAuthTag(arquivo.subarray(-16))
    return cifra.update(arquivo.subarray(42, -16), undefined, 'utf8') + cifra.final('utf8')
  }
  expect(JSON.parse(decifrar(arquivo.subarray(0, 42)))).toMatchObject({ versao: 1 })
  expect(() => decifrar(Buffer.alloc(42))).toThrow()
})

it('lê o cabeçalho que escreveu, mesmo de um pedaço de um arquivo maior', () => {
  const cabecalho = {
    custo: { log2N: 15, r: 8, p: 3 },
    sal: new Uint8Array(16).fill(7),
    vetor: new Uint8Array(12).fill(9),
    tamanho: 300,
  }
  const maior = new Uint8Array(5 + 42 + 300 + 16)
  maior.set(escreverCabecalho(cabecalho), 5)
  expect(lerCabecalho(maior.subarray(5))).toEqual(cabecalho)
})
