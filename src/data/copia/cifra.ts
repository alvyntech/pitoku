import type { Buffer } from 'react-native-quick-crypto'

import { InvalidBackupError, preparePassword } from '@/domain/backup'
import {
  CUSTO_ATUAL,
  escreverCabecalho,
  lerCabecalho,
  TAMANHO_DO_CABECALHO,
  TAMANHO_DO_SAL,
  TAMANHO_DO_SELO,
  TAMANHO_DO_VETOR,
  type Custo,
} from './formato'

// Só junta peças prontas: scrypt e AES-256-GCM, do OpenSSL. Nenhuma conta de cifra é feita aqui.
// Nos testes, a biblioteca é o `node:crypto`, que tem a mesma interface e o mesmo OpenSSL.

// Só carrega ao usar: o app abre sem esperar por ela.
const biblioteca = () => import('react-native-quick-crypto')

const CIFRA = 'aes-256-gcm'
const OPCOES = { authTagLength: TAMANHO_DO_SELO }

/** Roda fora da linha do JavaScript: a tela continua respondendo. */
async function derivarChave(
  senha: string,
  sal: Uint8Array,
  { log2N, r, p }: Custo,
): Promise<Uint8Array> {
  const { scrypt } = await biblioteca()
  const N = 2 ** log2N
  // A conta usa 128 * N * r bytes e mais um pouco. O dobro só evita esbarrar no limite da biblioteca.
  const maxmem = 2 * 128 * N * r
  return new Promise((resolver, rejeitar) => {
    scrypt(preparePassword(senha), sal, 32, { N, r, p, maxmem }, (erro, chave) => {
      if (erro || !chave) rejeitar(erro ?? new Error('O scrypt não devolveu a chave'))
      else resolver(chave)
    })
  })
}

function juntar(partes: Uint8Array[]): Uint8Array {
  const tudo = new Uint8Array(partes.reduce((total, { length }) => total + length, 0))
  let posicao = 0
  for (const parte of partes) {
    tudo.set(parte, posicao)
    posicao += parte.length
  }
  return tudo
}

/** Sal e vetor novos a cada cópia: duas cópias iguais, com a mesma senha, saem diferentes. */
export async function fechar(conteudo: Uint8Array, senha: string): Promise<Uint8Array> {
  const { createCipheriv, randomBytes } = await biblioteca()
  const sal = new Uint8Array(randomBytes(TAMANHO_DO_SAL))
  const vetor = new Uint8Array(randomBytes(TAMANHO_DO_VETOR))
  const chave = await derivarChave(senha, sal, CUSTO_ATUAL)
  // No GCM, o conteúdo cifrado tem o tamanho do original.
  const cabecalho = escreverCabecalho({
    custo: CUSTO_ATUAL,
    sal,
    vetor,
    tamanho: conteudo.length,
  })

  const cifra = createCipheriv(CIFRA, chave, vetor, OPCOES)
  cifra.setAAD(cabecalho as Buffer)
  const cifrado = juntar([cifra.update(conteudo), cifra.final()])
  return juntar([cabecalho, cifrado, cifra.getAuthTag()])
}

export async function abrir(arquivo: Uint8Array, senha: string): Promise<Uint8Array> {
  const { custo, sal, vetor, tamanho } = lerCabecalho(arquivo)
  const { createDecipheriv } = await biblioteca()
  const chave = await derivarChave(senha, sal, custo)
  const fim = TAMANHO_DO_CABECALHO + tamanho

  const cifra = createDecipheriv(CIFRA, chave, vetor, OPCOES)
  cifra.setAAD(arquivo.slice(0, TAMANHO_DO_CABECALHO) as Buffer)
  cifra.setAuthTag(arquivo.slice(fim) as Buffer)
  const conteudo = cifra.update(arquivo.slice(TAMANHO_DO_CABECALHO, fim))
  try {
    // É aqui que o selo é conferido. Antes disso, o que foi decifrado não vale nada.
    return juntar([conteudo, cifra.final()])
  } catch {
    throw new InvalidBackupError('wont-open')
  }
}
