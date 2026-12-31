import { describe, expect, it } from 'vitest'

import {
  abrirBancoCifrado,
  decidirPasso,
  podeRecomecar,
  type EstadoDoArquivo,
  type FalhaAoAbrir,
  type Partes,
} from './abertura'

interface Arquivo {
  chave: string
  cifrado: boolean
  registros: string[]
}

/** Um aparelho de mentira: o que está no cofre e o que está no disco. */
class Aparelho {
  chave: string | null = null
  arquivo: Arquivo | null = null
  cofreFalhaAoLer = false
  cofreFalhaAoGuardar = false
  cofreIgnoraGravacao = false
  versaoDaCifra: string | null = '4.9.0 community'
  chaveIgnorada = false
  discoCheio = false
  migracao: 'pronto' | 'mais-novo' | 'falha' = 'pronto'
  conexoesAbertas = 0
  chavesGeradas = 0

  partes(): Partes<Arquivo> {
    return {
      versaoDaCifra: async () => this.versaoDaCifra,
      lerChave: async () => {
        if (this.cofreFalhaAoLer) throw new Error('cofre')
        return this.chave
      },
      guardarChave: async (chave) => {
        if (this.cofreFalhaAoGuardar) throw new Error('cofre')
        if (!this.cofreIgnoraGravacao) this.chave = chave
      },
      gerarChave: async () => (++this.chavesGeradas).toString(16).padStart(64, '0'),
      estadoDoArquivo: async (): Promise<EstadoDoArquivo> => {
        if (!this.arquivo) return 'ausente'
        return this.arquivo.cifrado ? 'cifrado' : 'sem-cifra'
      },
      criarBanco: async (chave) => {
        if (this.discoCheio) throw new Error('disco cheio')
        this.arquivo = { chave, cifrado: !this.chaveIgnorada, registros: [] }
      },
      abrirBanco: async (chave) => {
        if (this.arquivo?.chave !== chave) throw new Error(`file is not a database: ${chave}`)
        this.conexoesAbertas++
        return this.arquivo
      },
      migrarBanco: async () => {
        if (this.migracao === 'falha') throw new Error('migração')
        return this.migracao
      },
      fecharBanco: async () => {
        this.conexoesAbertas--
      },
    }
  }

  abrir = () => abrirBancoCifrado(this.partes())

  retrato = () => structuredClone({ chave: this.chave, arquivo: this.arquivo })
}

async function aparelhoComDiario() {
  const aparelho = new Aparelho()
  const abertura = await aparelho.abrir()
  if (abertura.tipo !== 'aberto') throw new Error('não abriu')
  abertura.banco.registros.push('Dia completo, 02/03')
  return aparelho
}

async function registros(aparelho: Aparelho) {
  const abertura = await aparelho.abrir()
  if (abertura.tipo === 'falha') throw new Error(abertura.falha)
  return abertura.banco.registros
}

/** A abertura falha com este motivo, e o que estava no aparelho continua igual. */
async function esperaFalhaSemMexer(aparelho: Aparelho, falha: FalhaAoAbrir) {
  const antes = aparelho.retrato()
  expect(await aparelho.abrir()).toEqual({ tipo: 'falha', falha })
  expect(aparelho.retrato()).toEqual(antes)
}

describe('decidirPasso', () => {
  it.each([
    [false, 'ausente', 'criar-chave-e-banco'],
    [true, 'ausente', 'criar-banco'],
    [true, 'cifrado', 'abrir'],
    [false, 'cifrado', 'chave-ausente'],
    [true, 'sem-cifra', 'arquivo-legivel'],
    [false, 'sem-cifra', 'arquivo-legivel'],
  ] as const)('com chave: %s, arquivo: %s, o passo é %s', (temChave, arquivo, passo) => {
    expect(decidirPasso(temChave, arquivo)).toBe(passo)
  })
})

describe('uso normal', () => {
  it('cria a chave e o banco na primeira vez', async () => {
    const aparelho = new Aparelho()
    expect((await aparelho.abrir()).tipo).toBe('aberto')
    expect(aparelho.chave).toMatch(/^[0-9a-f]{64}$/)
    expect(aparelho.arquivo?.chave).toBe(aparelho.chave)
  })

  it('usa a mesma chave nas próximas vezes', async () => {
    const aparelho = await aparelhoComDiario()
    expect(await registros(aparelho)).toEqual(['Dia completo, 02/03'])
    expect(aparelho.chavesGeradas).toBe(1)
  })
})

describe('reinstalar, restaurar e trocar de aparelho', () => {
  it('reinstalar no iPhone: a chave ficou, e o diário começa vazio com ela', async () => {
    const aparelho = await aparelhoComDiario()
    const chave = aparelho.chave
    aparelho.arquivo = null
    expect(await registros(aparelho)).toEqual([])
    expect(aparelho.chave).toBe(chave)
  })

  it('reinstalar no Android: nada ficou, e o diário começa vazio com outra chave', async () => {
    const aparelho = await aparelhoComDiario()
    const chave = aparelho.chave
    aparelho.arquivo = null
    aparelho.chave = null
    expect(await registros(aparelho)).toEqual([])
    expect(aparelho.chave).not.toBe(chave)
  })

  it('aparelho novo, sem o banco no backup: o diário começa vazio', async () => {
    expect(await registros(new Aparelho())).toEqual([])
  })

  it('aparelho novo que recebeu o banco sem a chave: explica e não cria outra', async () => {
    const novo = new Aparelho()
    novo.arquivo = (await aparelhoComDiario()).arquivo
    await esperaFalhaSemMexer(novo, 'chave-ausente')
    expect(novo.chavesGeradas).toBe(0)
  })

  it('aparelho com outra chave que recebeu o banco: explica e não troca a chave', async () => {
    const outro = new Aparelho()
    outro.chave = 'f'.repeat(64)
    outro.arquivo = (await aparelhoComDiario()).arquivo
    await esperaFalhaSemMexer(outro, 'banco-ilegivel')
  })
})

it('se não der para criar o banco, explica e usa a mesma chave na próxima vez', async () => {
  const aparelho = new Aparelho()
  aparelho.discoCheio = true
  expect(await aparelho.abrir()).toEqual({ tipo: 'falha', falha: 'banco-ilegivel' })
  aparelho.discoCheio = false
  expect(await registros(aparelho)).toEqual([])
  expect(aparelho.chavesGeradas).toBe(1)
})

describe('cofre indisponível', () => {
  it('não confunde erro de leitura com falta de chave, e abre quando o cofre volta', async () => {
    const aparelho = await aparelhoComDiario()
    aparelho.cofreFalhaAoLer = true
    await esperaFalhaSemMexer(aparelho, 'cofre-indisponivel')
    aparelho.cofreFalhaAoLer = false
    expect(await registros(aparelho)).toEqual(['Dia completo, 02/03'])
  })

  it('no primeiro uso, não cria nada', async () => {
    const aparelho = new Aparelho()
    aparelho.cofreFalhaAoLer = true
    await esperaFalhaSemMexer(aparelho, 'cofre-indisponivel')
  })

  it.each(['cofreFalhaAoGuardar', 'cofreIgnoraGravacao'] as const)(
    'não cria o banco se a chave não ficou guardada (%s)',
    async (defeito) => {
      const aparelho = new Aparelho()
      aparelho[defeito] = true
      await esperaFalhaSemMexer(aparelho, 'cofre-indisponivel')
    },
  )
})

describe('sem cifra', () => {
  it.each([null, ''])('sem o SQLCipher (%j), não cria chave nem banco', async (versao) => {
    const aparelho = new Aparelho()
    aparelho.versaoDaCifra = versao
    await esperaFalhaSemMexer(aparelho, 'sem-cifra')
  })

  it('sem o SQLCipher, não toca em um diário que já existe', async () => {
    const aparelho = await aparelhoComDiario()
    aparelho.versaoDaCifra = null
    await esperaFalhaSemMexer(aparelho, 'sem-cifra')
  })

  it('recusa o banco novo se o arquivo saiu legível', async () => {
    const aparelho = new Aparelho()
    aparelho.chaveIgnorada = true
    expect(await aparelho.abrir()).toEqual({ tipo: 'falha', falha: 'sem-cifra' })
  })

  it('recusa um banco legível que já estava no aparelho', async () => {
    const aparelho = await aparelhoComDiario()
    aparelho.arquivo!.cifrado = false
    await esperaFalhaSemMexer(aparelho, 'arquivo-legivel')
  })
})

describe('migrações', () => {
  it.each([
    ['falha', 'nao-atualizou'],
    ['mais-novo', 'banco-mais-novo'],
  ] as const)('com %s, explica, fecha o banco e não mexe em nada', async (migracao, falha) => {
    const aparelho = await aparelhoComDiario()
    aparelho.migracao = migracao
    aparelho.conexoesAbertas = 0
    await esperaFalhaSemMexer(aparelho, falha)
    expect(aparelho.conexoesAbertas).toBe(0)

    aparelho.migracao = 'pronto'
    expect(await registros(aparelho)).toEqual(['Dia completo, 02/03'])
  })
})

it('uma chave fora do formato não é usada nem trocada', async () => {
  const aparelho = await aparelhoComDiario()
  aparelho.chave = "'; --"
  await esperaFalhaSemMexer(aparelho, 'banco-ilegivel')
})

it('só oferece apagar o que não abre quando esperar ou atualizar o app não resolve', () => {
  const falhas: FalhaAoAbrir[] = [
    'sem-cifra',
    'arquivo-legivel',
    'cofre-indisponivel',
    'chave-ausente',
    'banco-ilegivel',
    'nao-atualizou',
    'banco-mais-novo',
    'apagar-incompleto',
  ]
  expect(falhas.filter(podeRecomecar)).toEqual([
    'arquivo-legivel',
    'chave-ausente',
    'banco-ilegivel',
  ])
})
