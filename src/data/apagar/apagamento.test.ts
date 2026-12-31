import { describe, expect, it } from 'vitest'

import { pedirApagamento, terminarApagamento, type PartesDoApagamento } from './apagamento'

const TUDO = { chave: true, banco: true, temporarios: true }
type Passo = keyof PartesDoApagamento

/** Um aparelho de mentira, em que cada passo pode falhar ou ser o último antes de o app fechar. */
class Aparelho {
  marca = false
  aberto = true
  guardado = { ...TUDO }
  feitos: Passo[] = []
  falham = new Set<Passo>()
  fechaAntesDe: Passo | null = null
  /** O passo que faz o trabalho, mas o app fecha antes de saber. */
  fechaDepoisDe: Passo | null = null

  private passo(nome: Passo, acao: () => void) {
    return () => {
      // Uma promessa que nunca termina: é o que o código vê quando o sistema encerra o app.
      const fechou = new Promise<void>(() => {})
      if (this.fechaAntesDe === nome) return fechou
      this.feitos.push(nome)
      if (this.falham.has(nome)) return Promise.reject(new Error(nome))
      acao()
      return this.fechaDepoisDe === nome ? fechou : Promise.resolve()
    }
  }

  partes: PartesDoApagamento = {
    marcado: async () => this.marca,
    marcar: this.passo('marcar', () => (this.marca = true)),
    desmarcar: this.passo('desmarcar', () => (this.marca = false)),
    fecharBanco: this.passo('fecharBanco', () => (this.aberto = false)),
    apagarChave: this.passo('apagarChave', () => (this.guardado.chave = false)),
    apagarBanco: this.passo('apagarBanco', () => {
      if (this.aberto) throw new Error('ainda aberto')
      this.guardado.banco = false
    }),
    apagarTemporarios: this.passo('apagarTemporarios', () => (this.guardado.temporarios = false)),
  }

  /** O app abre de novo: a memória se foi, e o que está no aparelho continua. */
  reabrir() {
    this.aberto = false
    this.feitos = []
    this.falham.clear()
    this.fechaAntesDe = null
    this.fechaDepoisDe = null
  }

  async apagarAteFechar() {
    const apagar = async () => {
      await pedirApagamento(this.partes)
      await terminarApagamento(this.partes)
    }
    await Promise.race([apagar(), new Promise((seguir) => setTimeout(seguir, 5))])
  }
}

const VAZIO = { chave: false, banco: false, temporarios: false }
const PASSOS = [
  'fecharBanco',
  'apagarChave',
  'apagarBanco',
  'apagarTemporarios',
  'desmarcar',
] as const

it('marca antes de tudo, tira a chave antes do banco e só desmarca no fim', async () => {
  const aparelho = new Aparelho()
  await pedirApagamento(aparelho.partes)
  expect(await terminarApagamento(aparelho.partes)).toBe('apagou')
  expect(aparelho.feitos).toEqual(['marcar', ...PASSOS])
  expect(aparelho.guardado).toEqual(VAZIO)
  expect(aparelho.marca).toBe(false)
})

it('sem pedido, não toca em nada', async () => {
  const aparelho = new Aparelho()
  expect(await terminarApagamento(aparelho.partes)).toBe('sem-pedido')
  expect(aparelho.feitos).toEqual([])
  expect(aparelho.guardado).toEqual(TUDO)
})

it('se a marca não ficar guardada, avisa e não apaga nada, nem na próxima abertura', async () => {
  const aparelho = new Aparelho()
  aparelho.falham.add('marcar')
  await expect(pedirApagamento(aparelho.partes)).rejects.toThrow()
  aparelho.reabrir()
  expect(await terminarApagamento(aparelho.partes)).toBe('sem-pedido')
  expect(aparelho.guardado).toEqual(TUDO)
})

it('criar a marca pode falhar em silêncio: vale o que está no aparelho', async () => {
  const aparelho = new Aparelho()
  aparelho.partes.marcar = async () => undefined
  await expect(pedirApagamento(aparelho.partes)).rejects.toThrow()
  expect(aparelho.guardado).toEqual(TUDO)
})

describe.each(PASSOS)('no passo %s', (passo) => {
  it.each(['fechaAntesDe', 'fechaDepoisDe'] as const)(
    'se o app fechar (%s), termina na próxima abertura',
    async (quando) => {
      const aparelho = new Aparelho()
      aparelho[quando] = passo
      await aparelho.apagarAteFechar()
      aparelho.reabrir()
      // Se só faltava saber que a marca saiu, já não há pedido.
      expect(await terminarApagamento(aparelho.partes)).not.toBe('sobrou')
      expect(aparelho.guardado).toEqual(VAZIO)
      expect(aparelho.marca).toBe(false)
    },
  )

  it('se falhar, tenta os outros, diz que sobrou e deixa tentar de novo', async () => {
    const aparelho = new Aparelho()
    aparelho.falham.add(passo)
    await pedirApagamento(aparelho.partes)
    expect(await terminarApagamento(aparelho.partes)).toBe('sobrou')
    expect(aparelho.marca).toBe(true)
    expect(aparelho.feitos).toContain('apagarTemporarios')

    aparelho.falham.clear()
    expect(await terminarApagamento(aparelho.partes)).toBe('apagou')
    expect(aparelho.guardado).toEqual(VAZIO)
    expect(aparelho.marca).toBe(false)
  })
})
