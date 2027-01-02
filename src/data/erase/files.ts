import { Directory, File, Paths } from 'expo-file-system'
import { defaultDatabaseDirectory, deleteDatabaseAsync } from 'expo-sqlite'

const NOME_DA_MARCA = 'pitoku.apagando'

// Ao lado do banco, que já fica fora do backup do sistema.
export const pastaDoBanco = () => new Directory(`file://${defaultDatabaseDirectory}`)
const marca = () => new File(pastaDoBanco(), NOME_DA_MARCA)

export async function marcar(): Promise<void> {
  marca().create({ intermediates: true, overwrite: true })
}

export async function marcado(): Promise<boolean> {
  return marca().exists
}

export async function desmarcar(): Promise<void> {
  marca().delete()
}

const ehAMarca = (item: File | Directory) => item.name === NOME_DA_MARCA

/** Apaga o banco e tudo o que estiver na pasta dele, como o `-wal` de uma tentativa interrompida. */
export async function apagarArquivosDoBanco(nome: string): Promise<void> {
  const pasta = pastaDoBanco()
  if (!pasta.exists) return
  // Recusa se ainda houver uma conexão aberta. Apagar o arquivo direto deixaria ela gravando.
  if (new File(pasta, nome).exists) await deleteDatabaseAsync(nome)
  for (const item of pasta.list()) {
    if (!ehAMarca(item)) item.delete()
  }
  if (!pasta.list().every(ehAMarca)) throw new Error('Sobrou um arquivo na pasta do banco')
}

/** O que o app escreve com dados da família fora do banco: a cópia cifrada e o PDF da reunião. */
const TEM_DADOS = /\.(pitoku|pdf)$/i

function temDados(item: File | Directory): boolean {
  if (item instanceof File) return TEM_DADOS.test(item.name)
  try {
    return item.list().some(temDados)
  } catch {
    // Uma pasta que o app não pode ler é do sistema, e não foi ele que escreveu.
    return false
  }
}

/**
 * Esvazia as pastas de arquivos temporários. O sistema também usa essas pastas e pode não deixar apagar
 * o que é dele. Isso só conta como falha se sobrar um arquivo de `TEM_DADOS`. Imagens de tela do sistema
 * não contam, e elas podem mostrar o diário: veja o ADR 0009.
 */
export async function apagarTemporarios(): Promise<void> {
  const pastas = [
    Paths.cache,
    // No iPhone, o arquivo escolhido em “Trazer uma cópia” é copiado para cá. No Android não existe.
    new Directory(Paths.cache, '..', '..', 'tmp'),
  ]
  for (const pasta of pastas) {
    if (!pasta.exists) continue
    for (const item of pasta.list()) {
      try {
        item.delete()
      } catch {
        // A conferência abaixo decide se faz falta.
      }
    }
    if (pasta.list().some(temDados)) throw new Error('Sobrou um arquivo temporário')
  }
}
