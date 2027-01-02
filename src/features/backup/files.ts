import { Directory, File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

import { InvalidBackupError } from '@/domain/backup'

// Um arquivo sem tipo conhecido. Com outro tipo, o sistema poderia trocar a extensão.
const TIPO = 'application/octet-stream'

/** Anos de registros em texto cabem com folga. Um vídeo escolhido por engano não entra na memória. */
const TAMANHO_MAXIMO = 64 * 1024 * 1024

/** Abre a escolha de arquivos do sistema. Nulo se a pessoa desistir. */
export async function escolherArquivo(): Promise<Uint8Array | null> {
  // Sem filtro de tipo: o sistema não conhece o .pitoku e o deixaria apagado na lista.
  const { result: arquivo } = await File.pickFileAsync()
  if (!arquivo) return null
  if (arquivo.size > TAMANHO_MAXIMO) throw new InvalidBackupError('not-a-backup')
  return arquivo.bytes()
}

/** Folha de compartilhamento do sistema. No iPhone, ela também salva em Arquivos. */
export async function compartilhar(copia: Uint8Array, nome: string): Promise<void> {
  // A anterior sai agora, e não ao fechar a folha: no Android, o outro app ainda pode estar lendo.
  const pasta = new Directory(Paths.cache, 'copias')
  if (pasta.exists) pasta.delete()
  pasta.create()
  const arquivo = new File(pasta, nome)
  await arquivo.write(copia)
  await shareAsync(arquivo.uri, { mimeType: TIPO })
}

/** Guarda em uma pasta do aparelho, sem depender de outro app. `false` se a pessoa desistir. */
export async function salvarEmPasta(copia: Uint8Array, nome: string): Promise<boolean> {
  const pasta = await Directory.pickDirectoryAsync().catch(() => null)
  if (!pasta) return false
  const arquivo = pasta.createFile(nome, TIPO)
  try {
    await arquivo.write(copia)
    // Quem descobre um arquivo pela metade só na hora de restaurar já perdeu o diário.
    if ((await arquivo.bytes()).length !== copia.length) {
      throw new Error('O arquivo ficou incompleto')
    }
  } catch (erro) {
    // Com o nome definitivo, o resto passaria por uma cópia boa.
    try {
      arquivo.delete()
    } catch {
      // Se nem apagar der, o erro que importa é o da gravação.
    }
    throw erro
  }
  return true
}
