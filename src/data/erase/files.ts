import { Directory, File, Paths } from 'expo-file-system'
import { defaultDatabaseDirectory, deleteDatabaseAsync } from 'expo-sqlite'

const MARKER_NAME = 'pitoku.erasing'

// Ao lado do banco, que já fica fora do backup do sistema.
export const databaseFolder = () => new Directory(`file://${defaultDatabaseDirectory}`)
const marker = () => new File(databaseFolder(), MARKER_NAME)

export async function mark(): Promise<void> {
  marker().create({ intermediates: true, overwrite: true })
}

export async function isMarked(): Promise<boolean> {
  return marker().exists
}

export async function unmark(): Promise<void> {
  marker().delete()
}

const isMarker = (item: File | Directory) => item.name === MARKER_NAME

/** Apaga o banco e tudo o que estiver na pasta dele, como o `-wal` de uma tentativa interrompida. */
export async function eraseDatabaseFiles(name: string): Promise<void> {
  const folder = databaseFolder()
  if (!folder.exists) return
  // Recusa se ainda houver uma conexão aberta. Apagar o arquivo direto deixaria ela gravando.
  if (new File(folder, name).exists) await deleteDatabaseAsync(name)
  for (const item of folder.list()) {
    if (!isMarker(item)) item.delete()
  }
  if (!folder.list().every(isMarker)) throw new Error('Sobrou um arquivo na pasta do banco')
}

/** O que o app escreve com dados da família fora do banco: a cópia cifrada e o PDF da reunião. */
const FAMILY_FILE = /\.(pitoku|pdf)$/i

function hasFamilyData(item: File | Directory): boolean {
  if (item instanceof File) return FAMILY_FILE.test(item.name)
  try {
    return item.list().some(hasFamilyData)
  } catch {
    // Uma pasta que o app não pode ler é do sistema, e não foi ele que escreveu.
    return false
  }
}

/**
 * Esvazia as pastas de arquivos temporários. O sistema também usa essas pastas e pode não deixar apagar
 * o que é dele. Isso só conta como falha se sobrar um arquivo de `FAMILY_FILE`. Imagens de tela do sistema
 * não contam, e elas podem mostrar o diário: veja o ADR 0009.
 */
export async function eraseTempFiles(): Promise<void> {
  const folders = [
    Paths.cache,
    // No iPhone, o arquivo escolhido em “Trazer uma cópia” é copiado para cá. No Android não existe.
    new Directory(Paths.cache, '..', '..', 'tmp'),
  ]
  for (const folder of folders) {
    if (!folder.exists) continue
    for (const item of folder.list()) {
      try {
        item.delete()
      } catch {
        // A conferência abaixo decide se faz falta.
      }
    }
    if (folder.list().some(hasFamilyData)) throw new Error('Sobrou um arquivo temporário')
  }
}
