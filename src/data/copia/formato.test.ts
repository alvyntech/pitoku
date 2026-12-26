import { createDecipheriv, scryptSync } from 'node:crypto'
import { expect, it } from 'vitest'

import { conexaoDeTeste } from '../banco/conexao-de-teste'
import { abrirCopia } from './copia'
import { escreverCabecalho, lerCabecalho } from './formato'

/**
 * Uma cópia fictícia no formato 1, com o banco na versão 1. Não mude nem gere de novo: é como as cópias
 * que as famílias já guardaram, e todo app novo precisa abri-la.
 */
const COPIA_DO_FORMATO_1 = Buffer.from(
  `
  UElUT0tVARAIAh1BLlMuZnvZ68S6RWlQS5CjLdZgwADzupZ41Z4AAARQW8oJIJMgg0CHRAC3brLq2iFZjziwRrNIIKfPTjb6
  u3/XYMuI3/Etcvd+GcO28gCgmmnupYa/ZOVIcm1vKuOICbY8ZSwYS+cC4yzOJn/gY5hPIUNE8xMB9DVLahxywqUAJouyNXzK
  I7xZsqHcqjOEsGkad1fz6xiJe3HMV1ASuRN5XhE1gRvLa0CZfJXmWv6czHvyKgTMYvES/sJxBYp5G0jXbQmykGICt+hSsWOD
  dhsyt6vaJp6DS7mP9T9cWQNFQCxaJGGvtQ6cxewwccwLDgfixhVvAhGGT1wqQYOC/YVnVJMWQBZIK/v9qoyIHSStFaXmfajE
  MHkPexI7eWxwVuKuurPqNdAXWjNy+8ZjadOyhFHw6Pr281nZG2SjXp97CwyyVbGiC+BXe3FVcvV9l0n9bs3BQ7NuRezn/bMe
  5KeDZFMeOBqp+BrH5a13u4ZM6N138YGV7LSXsKiRrZSPvnbe83UXXDi82Hg0avdznKvl9MfydP/5oOg+2vSn7STTxXIpnPC8
  5ycbdMct/Ohk1b4zpYlgEPPdF1xs0qIOLuZt79cwKerfdkn9rxHKZwUzyvr9LyesGvS5RoIfwpwEM9YoM3G/J39lYv7sPFtp
  I0uP2MLVoP2wr7T+8SCUOsiIjaOek+SMwRtZNr8IjPJsY2o2j/KvqzXJCb/PkW1pquR2G+ESzCrIHGF9Mxa8hqDFYdLkn1eY
  e9+jPcWn+sgFmij//98yIBMLgLFU9GWAU4bSu0N9No2h1OWqms7qW9cK7haP2SrLlhQgFwnd/E7weV8pjqpYQ7aLaoFfZbKH
  SuClJHpV4Ws2Bv65AlhmYlyI8RJJi9/7iU1FPr+JgLzg+56nKNfnFFBvqPQqiugG+RR88DN9OrErc2hg6IM2wIqPlWcSLvyD
  750P6IhWumDeIH9hHz0DwH64jci3n0oreXPYz+HoPetMNebXNjUUp5flgluAE1Vq5uanfI8gvUk2ROSHHA5trefWO928Wyie
  gfKsi0hcxj3IpgaYRAxYR4DiBixAmmL1zDa9EJsZFA5qn1W0CX4Kd7QhWEbj4bZJiEAr7kj37dtxTPdPb1t59KQFcIDMKguH
  sUlVha7eXAtgil6UvOrj23IgMcaJGxN7IIMMINQaAspFM4ePA+6XGpJT5mqWreJnaI+7am0LQpbgMHY+pzADGZ59rQ5kMrmD
  67y1HCFxpfG3q762WgTmgzEP65e0WRpKAxP8IreK1UKMfRRa3xVBdpT+mWasAuH1ZEd7Og3E0MW6/earwWYCf/hp82gwVEET
  k9aoMUKZ3RuGAKB95yvFO8Xr9nKY78ZS6UCo4QOqSYlFDIA1SEYWGZNQQeQGUmEMQAovatGz4GWwZ3x+hE4Hqzq2n/IrCTWd
  hpEIsyNIDlzsqJvaQDEUtegXNzEpy4lErc+mUYESdlQtj7YxQ6N8aI7Thl8HMpjbEUitOChJ37cDsa1J8qEy3bZjRYd9Mias
  axRanPUUC8Ggxg==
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
  expect(resumo).toEqual({ apelido: 'Léo', registros: 1, metas: 1, apoios: 1 })
  expect(tabelas.registro).toMatchObject([
    { tipo: 'funcionou', data: '2026-03-03', nota: 'Com o roteiro, começou logo.' },
  ])
  expect(tabelas.registro_versao).toHaveLength(1)
  expect(tabelas.revisao_semanal).toMatchObject([{ semana: '2026-03-02', resposta: 'parte' }])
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
