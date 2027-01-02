import type { Conexao } from '../banco/conexao'
import { abrir, fechar } from './cifra'
import { conferirDiario, lerDiario, type AbrirMemoria, type DiarioConferido } from './diario'

/** O arquivo .pitoku com o diário inteiro. */
export async function criarCopia(
  conexao: Conexao,
  senha: string,
  agora: Date,
): Promise<Uint8Array> {
  const texto = await lerDiario(conexao, agora)
  return fechar(new TextEncoder().encode(texto), senha)
}

/**
 * Abre e confere a cópia inteira, sem tocar no diário guardado. Dá `InvalidBackupError` com o motivo quando
 * ela não serve. Para trocar o diário, passe o resultado a `trocarDiario()`.
 */
export async function abrirCopia(
  arquivo: Uint8Array,
  senha: string,
  abrirMemoria: AbrirMemoria,
): Promise<DiarioConferido> {
  const conteudo = await abrir(arquivo, senha)
  return conferirDiario(new TextDecoder().decode(conteudo), abrirMemoria)
}
