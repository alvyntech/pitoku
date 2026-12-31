import { getRandomBytesAsync } from 'expo-crypto'
import { File, FileMode } from 'expo-file-system'
import * as Cofre from 'expo-secure-store'
import { defaultDatabaseDirectory, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite'

import * as apagamento from '../apagar/apagamento'
import * as arquivos from '../apagar/arquivos'
import { abrirBancoCifrado, type Abertura, type Partes } from './abertura'
import { estadoPeloInicio, TAMANHO_DO_INICIO } from './arquivo'
import { comandoDaChave, GRAVAR_PRIMEIRA_PAGINA, PROVAR_LEITURA, VERSAO_DA_CIFRA } from './comandos'
import { emTransacao } from './conexao'
import { migrar } from './migrar'

export type Banco = SQLiteDatabase

const NOME_DO_BANCO = 'pitoku.db'
const NOME_DA_CHAVE = 'pitoku.chave-do-banco'

// A chave não sai deste aparelho, nem em backup, e só é lida com a tela desbloqueada.
const OPCOES_DO_COFRE: Cofre.SecureStoreOptions = {
  keychainAccessible: Cofre.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

async function abrirCom(chave: string): Promise<Banco> {
  const banco = await openDatabaseAsync(NOME_DO_BANCO)
  try {
    await banco.execAsync(comandoDaChave(chave))
    await banco.getFirstAsync(PROVAR_LEITURA)
    return banco
  } catch (erro) {
    await banco.closeAsync()
    throw erro
  }
}

const partes: Partes<Banco> = {
  async versaoDaCifra() {
    const memoria = await openDatabaseAsync(':memory:')
    try {
      const linha = await memoria.getFirstAsync<{ cipher_version: string }>(VERSAO_DA_CIFRA)
      return linha?.cipher_version ?? null
    } finally {
      await memoria.closeAsync()
    }
  },

  lerChave: () => Cofre.getItemAsync(NOME_DA_CHAVE, OPCOES_DO_COFRE),

  guardarChave: (chave) => Cofre.setItemAsync(NOME_DA_CHAVE, chave, OPCOES_DO_COFRE),

  // A versão síncrona, getRandomBytes, cai em Math.random com o depurador remoto.
  async gerarChave() {
    const bytes = await getRandomBytesAsync(32)
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  },

  // Só é chamada sem conexão aberta: fechar outro acesso ao mesmo arquivo solta as travas do SQLite.
  async estadoDoArquivo() {
    const arquivo = new File(`file://${defaultDatabaseDirectory}`, NOME_DO_BANCO)
    if (!arquivo.exists) return estadoPeloInicio(null)
    const leitura = arquivo.open(FileMode.ReadOnly)
    try {
      return estadoPeloInicio(await leitura.readBytes(TAMANHO_DO_INICIO))
    } finally {
      leitura.close()
    }
  },

  async criarBanco(chave) {
    const banco = await abrirCom(chave)
    try {
      await banco.execAsync(GRAVAR_PRIMEIRA_PAGINA)
    } finally {
      await banco.closeAsync()
    }
  },

  abrirBanco: abrirCom,

  migrarBanco: (banco) => migrar(banco),

  fecharBanco: (banco) => banco.closeAsync(),
}

/** O diário aberto. Fica aqui até fechar, para que uma nova tentativa de apagar ainda o alcance. */
let aberto: Banco | null = null

const partesDoApagamento: apagamento.PartesDoApagamento = {
  marcar: arquivos.marcar,
  marcado: arquivos.marcado,
  desmarcar: arquivos.desmarcar,

  async fecharBanco() {
    if (!aberto) return
    // Espera a escrita que estiver na fila. Fechar no meio dela daria erro.
    await emTransacao(aberto, async () => undefined).catch(() => undefined)
    await aberto.closeAsync()
    aberto = null
  },

  async apagarChave() {
    await Cofre.deleteItemAsync(NOME_DA_CHAVE, OPCOES_DO_COFRE)
    if ((await partes.lerChave()) !== null) throw new Error('A chave continua no cofre')
  },

  apagarBanco: () => arquivos.apagarArquivosDoBanco(NOME_DO_BANCO),

  apagarTemporarios: arquivos.apagarTemporarios,
}

/** O apagamento terminou, e o diário novo ainda não abriu. Vale também nas próximas tentativas. */
let apagouSemReabrir = false

// Termina antes o que ficou pela metade: sem a chave, o resto pareceria um diário que não abre.
async function abrir(): Promise<Abertura<Banco>> {
  const fim = await apagamento.terminarApagamento(partesDoApagamento)
  if (fim === 'sobrou') return { tipo: 'falha', falha: 'apagar-incompleto' }
  if (fim === 'apagou') apagouSemReabrir = true

  const abertura = await abrirBancoCifrado(partes)
  if (abertura.tipo === 'falha') return { ...abertura, depoisDeApagar: apagouSemReabrir }
  aberto = abertura.banco
  apagouSemReabrir = false
  return abertura
}

let emAndamento: Promise<Abertura<Banco>> | null = null

/**
 * O único jeito de chegar ao banco. Chamadas ao mesmo tempo dividem a mesma abertura, para não
 * criar duas chaves. Depois de uma falha, a próxima chamada tenta de novo.
 */
export function abrirBanco(): Promise<Abertura<Banco>> {
  emAndamento ??= abrir().then(
    (abertura) => {
      if (abertura.tipo === 'falha') emAndamento = null
      return abertura
    },
    (erro: unknown) => {
      emAndamento = null
      throw erro
    },
  )
  return emAndamento
}

/**
 * Registra que a família confirmou apagar tudo. Quem apaga é a próxima chamada de `abrirBanco`, que
 * depois cria um diário vazio. Se rejeitar, nada mudou.
 */
export async function pedirApagamento(): Promise<void> {
  await apagamento.pedirApagamento(partesDoApagamento)
  emAndamento = null
}
