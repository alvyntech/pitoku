/**
 * A ordem de abrir o banco cifrado e o que fazer quando algo falta. Não importa Expo: o cofre, o
 * arquivo e o SQLite entram por parâmetro, para testar cada caso sem aparelho.
 *
 * Nada aqui apaga ou substitui uma chave ou um banco. Veja docs/adr/0005-chave-e-backup-do-banco.md.
 */

export type EstadoDoArquivo = 'ausente' | 'cifrado' | 'sem-cifra'

export type FalhaAoAbrir =
  /** O app foi compilado sem o SQLCipher, ou o banco que ele acabou de criar saiu legível. */
  | 'sem-cifra'
  /** Já havia no aparelho um arquivo do diário legível, sem cifra. */
  | 'arquivo-legivel'
  /** O cofre do aparelho deu erro ao ler ou ao guardar a chave. */
  | 'cofre-indisponivel'
  /** Há um diário no aparelho, e o cofre respondeu que não tem a chave. */
  | 'chave-ausente'
  /** Não deu para ler, criar ou abrir o arquivo, ou a chave guardada não serve para ele. */
  | 'banco-ilegivel'
  /** A chave abriu o diário, mas não deu para levá-lo ao formato desta versão. Nada mudou nele. */
  | 'nao-atualizou'
  /** O diário foi guardado por uma versão mais nova do app, que esta não sabe ler. */
  | 'banco-mais-novo'
  /** A família pediu para apagar tudo, e uma parte ainda está no aparelho. */
  | 'apagar-incompleto'

/**
 * Em quais falhas a tela oferece trazer uma cópia ou começar de novo, que apagam o diário que não abre.
 * Só onde esperar ou atualizar o app não resolve. O cofre pode voltar a responder, por exemplo.
 */
const PODE_RECOMECAR: Record<FalhaAoAbrir, boolean> = {
  'chave-ausente': true,
  'banco-ilegivel': true,
  'arquivo-legivel': true,
  'cofre-indisponivel': false,
  // O arquivo abre. Uma versão corrigida do app ainda pode ler tudo.
  'nao-atualizou': false,
  'banco-mais-novo': false,
  'sem-cifra': false,
  'apagar-incompleto': false,
}

export const podeRecomecar = (falha: FalhaAoAbrir): boolean => PODE_RECOMECAR[falha]

export type Abertura<Conexao> =
  | { tipo: 'aberto'; banco: Conexao }
  | {
      tipo: 'falha'
      falha: FalhaAoAbrir
      /** Tudo foi apagado, a pedido da família, e o que não abriu foi o diário novo. */
      depoisDeApagar?: boolean
    }

export interface Partes<Conexao> {
  /** Resposta de `PRAGMA cipher_version`, sem tocar no arquivo do diário. */
  versaoDaCifra(): Promise<string | null>
  /** `null` só quando o cofre respondeu e não há chave. Erro de leitura rejeita. */
  lerChave(): Promise<string | null>
  guardarChave(chave: string): Promise<void>
  /** 32 bytes aleatórios em hexadecimal. */
  gerarChave(): Promise<string>
  estadoDoArquivo(): Promise<EstadoDoArquivo>
  /** Cria o arquivo já cifrado e fecha a conexão. */
  criarBanco(chave: string): Promise<void>
  /** Abre e lê uma tabela interna, para provar que a chave serve. */
  abrirBanco(chave: string): Promise<Conexao>
  /** Aplica as migrações que faltam. Cada uma entra inteira ou não entra. */
  migrarBanco(banco: Conexao): Promise<'pronto' | 'mais-novo'>
  fecharBanco(banco: Conexao): Promise<void>
}

type Passo = 'abrir' | 'criar-banco' | 'criar-chave-e-banco' | FalhaAoAbrir

/** O que fazer com o que foi encontrado no aparelho. */
export function decidirPasso(temChave: boolean, arquivo: EstadoDoArquivo): Passo {
  if (arquivo === 'sem-cifra') return 'arquivo-legivel'
  if (arquivo === 'cifrado') return temChave ? 'abrir' : 'chave-ausente'
  return temChave ? 'criar-banco' : 'criar-chave-e-banco'
}

const CHAVE_VALIDA = /^[0-9a-f]{64}$/

export function chaveValida(chave: string): boolean {
  return CHAVE_VALIDA.test(chave)
}

class Falha extends Error {
  constructor(readonly falha: FalhaAoAbrir) {
    super(falha)
  }
}

// O erro original não segue adiante: a mensagem do SQLite pode trazer o comando com a chave.
async function tentar<T>(falha: FalhaAoAbrir, acao: () => Promise<T>): Promise<T> {
  try {
    return await acao()
  } catch {
    throw new Falha(falha)
  }
}

export async function abrirBancoCifrado<Conexao>(
  partes: Partes<Conexao>,
): Promise<Abertura<Conexao>> {
  try {
    return { tipo: 'aberto', banco: await abrir(partes) }
  } catch (erro) {
    if (erro instanceof Falha) return { tipo: 'falha', falha: erro.falha }
    throw erro
  }
}

async function abrir<Conexao>(partes: Partes<Conexao>): Promise<Conexao> {
  // Vem antes de tudo: sem o SQLCipher, `PRAGMA key` não faz nada e não dá erro.
  const versao = await tentar('sem-cifra', () => partes.versaoDaCifra())
  if (!versao) throw new Falha('sem-cifra')

  let chave = await tentar('cofre-indisponivel', () => partes.lerChave())
  const arquivo = await tentar('banco-ilegivel', () => partes.estadoDoArquivo())

  const passo = decidirPasso(chave !== null, arquivo)
  switch (passo) {
    case 'abrir':
      break
    case 'criar-chave-e-banco':
      chave = await criarChave(partes)
      await criarBanco(partes, chave)
      break
    case 'criar-banco':
      await criarBanco(partes, conferirChave(chave))
      break
    default:
      throw new Falha(passo)
  }

  const chaveDoBanco = conferirChave(chave)
  const banco = await tentar('banco-ilegivel', () => partes.abrirBanco(chaveDoBanco))
  return migrarOuFechar(partes, banco)
}

// Fecha se não der certo: a próxima tentativa volta a ler o arquivo, e isso pede nenhuma conexão.
async function migrarOuFechar<Conexao>(partes: Partes<Conexao>, banco: Conexao): Promise<Conexao> {
  try {
    const resultado = await tentar('nao-atualizou', () => partes.migrarBanco(banco))
    if (resultado === 'mais-novo') throw new Falha('banco-mais-novo')
    return banco
  } catch (erro) {
    await partes.fecharBanco(banco).catch(() => undefined)
    throw erro
  }
}

function conferirChave(chave: string | null): string {
  if (chave === null || !chaveValida(chave)) throw new Falha('banco-ilegivel')
  return chave
}

// Relê antes de criar o banco. No Android, o expo-secure-store não avisa quando a gravação falha,
// e um diário cifrado com uma chave que não foi guardada estaria perdido na próxima abertura.
function criarChave<Conexao>(partes: Partes<Conexao>): Promise<string> {
  return tentar('cofre-indisponivel', async () => {
    const nova = await partes.gerarChave()
    if (!chaveValida(nova)) throw new Error('chave fora do formato')
    await partes.guardarChave(nova)
    if ((await partes.lerChave()) !== nova) throw new Error('o cofre não guardou a chave')
    return nova
  })
}

async function criarBanco<Conexao>(partes: Partes<Conexao>, chave: string): Promise<void> {
  await tentar('banco-ilegivel', () => partes.criarBanco(chave))
  // A prova de que cifrou vem do próprio arquivo, antes do primeiro registro.
  const arquivo = await tentar('banco-ilegivel', () => partes.estadoDoArquivo())
  if (arquivo !== 'cifrado') throw new Falha('sem-cifra')
}
