import { Directory, File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

import { InvalidBackupError } from '@/domain/backup'

// Um arquivo sem tipo conhecido. Com outro tipo, o sistema poderia trocar a extensão.
const MIME_TYPE = 'application/octet-stream'

/** Anos de registros em texto cabem com folga. Um vídeo escolhido por engano não entra na memória. */
const MAX_SIZE = 64 * 1024 * 1024

/** Abre a escolha de arquivos do sistema. Nulo se a pessoa desistir. */
export async function pickFile(): Promise<Uint8Array | null> {
  // Sem filtro de tipo: o sistema não conhece o .pitoku e o deixaria apagado na lista.
  const { result: file } = await File.pickFileAsync()
  if (!file) return null
  if (file.size > MAX_SIZE) throw new InvalidBackupError('not-a-backup')
  return file.bytes()
}

/** Folha de compartilhamento do sistema. No iPhone, ela também salva em Arquivos. */
export async function share(backup: Uint8Array, name: string): Promise<void> {
  // A anterior sai agora, e não ao fechar a folha: no Android, o outro app ainda pode estar lendo.
  const folder = new Directory(Paths.cache, 'backups')
  if (folder.exists) folder.delete()
  folder.create()
  const file = new File(folder, name)
  await file.write(backup)
  await shareAsync(file.uri, { mimeType: MIME_TYPE })
}

/** Guarda em uma pasta do aparelho, sem depender de outro app. `false` se a pessoa desistir. */
export async function saveToFolder(backup: Uint8Array, name: string): Promise<boolean> {
  const folder = await Directory.pickDirectoryAsync().catch(() => null)
  if (!folder) return false
  const file = folder.createFile(name, MIME_TYPE)
  try {
    await file.write(backup)
    // Quem descobre um arquivo pela metade só na hora de restaurar já perdeu o diário.
    if ((await file.bytes()).length !== backup.length) {
      throw new Error('O arquivo ficou incompleto')
    }
  } catch (error) {
    // Com o nome definitivo, o resto passaria por uma cópia boa.
    try {
      file.delete()
    } catch {
      // Se nem apagar der, o erro que importa é o da gravação.
    }
    throw error
  }
  return true
}
