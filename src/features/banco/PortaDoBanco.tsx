import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Alert } from 'react-native'

import { canStartOver, type OpenResult } from '@/data/database/opening'
import { openDatabase, requestErase, type Database } from '@/data/database/database'
import { replaceDiary, type CheckedDiary } from '@/data/backup/diary'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaApagando } from './TelaApagando'
import { TelaBancoIndisponivel } from './TelaBancoIndisponivel'

type ApagarTudo = (aoComecar: () => void) => Promise<void>
type Recomecar = (copia: CheckedDiary | null, aindaNaoAbre: () => Promise<boolean>) => Promise<void>
type Aviso = { title: string; message: string }

const ContextoDoBanco = createContext<Database | null>(null)
const ContextoDeApagar = createContext<ApagarTudo | null>(null)
const ContextoDeRecomecar = createContext<Recomecar | null>(null)

// Um erro fora dos casos previstos também vira uma tela com explicação, e não uma tela vazia.
const abrirSemRejeitar = (): Promise<OpenResult<Database>> =>
  openDatabase().catch(() => ({ type: 'failure', failure: 'unreadable-database' }))

const faltaApagar = (abertura: OpenResult<Database> | null) =>
  abertura?.type === 'failure' && abertura.failure === 'erase-incomplete'

type Props = {
  children: ReactNode
  /** Depois de cada tentativa de abrir, que pode ter terminado de apagar tudo. */
  aoAbrir?: () => void
}

const avisarPeloSistema = ({ title: titulo, message: mensagem }: Aviso) =>
  Alert.alert(titulo, mensagem)

/**
 * Só mostra o app com o banco aberto e cifrado. Se não abrir, explica, e só apaga o que não abre depois
 * de duas confirmações da família.
 */
export function PortaDoBanco({ children, aoAbrir }: Props) {
  const [abertura, setAbertura] = useState<OpenResult<Database> | null>(null)
  const [tentando, setTentando] = useState(false)
  const [apagando, setApagando] = useState(false)
  const { erase: apagar, database: textos, backup: textosDaCopia } = useTextos()
  /** Uma cópia já conferida, à espera do diário vazio. Se o app fechar antes, a família a traz de novo. */
  const [copiaEmEspera, setCopiaEmEspera] = useState<CheckedDiary | null>(null)
  const aberturaAtual = useRef<OpenResult<Database> | null>(null)
  const pedidoEmCurso = useRef(false)

  function terminarDeAbrir(resultado: OpenResult<Database>) {
    aberturaAtual.current = resultado
    setAbertura(resultado)
    aoAbrir?.()
  }
  const naPrimeiraVez = useEffectEvent(terminarDeAbrir)

  useEffect(() => {
    let montado = true
    void abrirSemRejeitar().then((resultado) => {
      if (montado) naPrimeiraVez(resultado)
    })
    return () => {
      montado = false
    }
  }, [])

  async function tentarDeNovo() {
    const faltavaApagar = faltaApagar(abertura)
    setTentando(true)
    const aviso = await reabrir(faltavaApagar, copiaEmEspera)
    setTentando(false)
    if (aviso) avisarPeloSistema(aviso)
  }

  /** Abre e, se havia um pedido de apagar, diz como ele terminou. A cópia entra antes de as telas lerem. */
  async function reabrir(
    terminaDeApagar: boolean,
    copia: CheckedDiary | null,
  ): Promise<Aviso | null> {
    const resultado = await abrirSemRejeitar()
    const aviso = await comoTerminou(resultado, terminaDeApagar, copia)
    setCopiaEmEspera(resultado.type === 'failure' ? copia : null)
    terminarDeAbrir(resultado)
    return aviso
  }

  async function comoTerminou(
    resultado: OpenResult<Database>,
    terminaDeApagar: boolean,
    copia: CheckedDiary | null,
  ): Promise<Aviso | null> {
    if (faltaApagar(resultado)) return null
    // Vale também se o diário novo não abrir.
    if (!copia) return terminaDeApagar ? apagar.erased : null
    if (resultado.type === 'failure') return null
    try {
      await replaceDiary(resultado.database, copia)
      return textosDaCopia.restore.restored
    } catch {
      return textos.restoreFailed
    }
  }

  /**
   * Um pedido por vez, e só para o diário que estava na tela quando ele foi feito. Uma segunda pergunta
   * do sistema, respondida mais tarde, apagaria o diário que a primeira acabou de criar.
   */
  async function seAindaVale(pedido: () => Promise<void>) {
    if (pedidoEmCurso.current || abertura !== aberturaAtual.current) return
    pedidoEmCurso.current = true
    try {
      await pedido()
    } finally {
      pedidoEmCurso.current = false
    }
  }

  async function apagarEReabrir(copia: CheckedDiary | null, aoComecar?: () => void) {
    await requestErase()
    aoComecar?.()
    setApagando(true)
    const aviso = await reabrir(true, copia)
    setApagando(false)
    // Avisa pelo sistema, porque a tela que apagou já saiu.
    if (aviso) avisarPeloSistema(aviso)
  }

  const apagarTudo: ApagarTudo = (aoComecar) => seAindaVale(() => apagarEReabrir(null, aoComecar))

  const recomecar: Recomecar = (copia, aindaNaoAbre) =>
    seAindaVale(async () => {
      if (await aindaNaoAbre()) await apagarEReabrir(copia)
    })

  // A falha pode ter sido passageira, ou agora ser outra, em que apagar não é a saída.
  async function aindaNaoAbre(): Promise<boolean> {
    const resultado = await abrirSemRejeitar()
    if (resultado.type === 'failure' && canStartOver(resultado.failure)) return true
    terminarDeAbrir(resultado)
    if (resultado.type === 'open') avisarPeloSistema(textos.opensAgain)
    return false
  }

  if (abertura === null) return null
  if (apagando) return <TelaApagando />

  if (abertura.type === 'failure') {
    return (
      <TelaBancoIndisponivel
        // Outra falha, outra tela: uma folha aberta não volta sozinha.
        key={abertura.failure}
        falha={abertura.failure}
        depoisDeApagar={abertura.afterErase}
        temCopiaEmEspera={copiaEmEspera !== null}
        tentando={tentando}
        aoTentarDeNovo={() => void tentarDeNovo()}
        aoRecomecar={(copia) => recomecar(copia, aindaNaoAbre)}
      />
    )
  }

  return (
    <ContextoDeApagar value={apagarTudo}>
      <ContextoDeRecomecar value={recomecar}>
        <ContextoDoBanco value={abertura.database}>{children}</ContextoDoBanco>
      </ContextoDeRecomecar>
    </ContextoDeApagar>
  )
}

/**
 * Apaga o diário, a chave, a aparência escolhida e os arquivos temporários e recomeça com um diário
 * vazio. Pergunte antes de chamar. Rejeita só se nem começou, e nesse caso nada foi apagado.
 * `aoComecar` roda logo antes de todas as telas saírem.
 */
export function useApagarTudo(): ApagarTudo {
  const apagarTudo = use(ContextoDeApagar)
  if (!apagarTudo) throw new Error('useApagarTudo precisa estar dentro de PortaDoBanco')
  return apagarTudo
}

/**
 * Para quando o banco abre, mas o diário não pode ser lido. Apaga tudo e começa outro, com a cópia ou
 * vazio. `aindaNaoAbre` roda antes: se responder `false`, nada é apagado. Pergunte antes de chamar.
 */
export function useRecomecar(): Recomecar {
  const recomecar = use(ContextoDeRecomecar)
  if (!recomecar) throw new Error('useRecomecar precisa estar dentro de PortaDoBanco')
  return recomecar
}

/** O banco aberto. Só funciona dentro de `PortaDoBanco`. */
export function useBanco(): Database {
  const banco = use(ContextoDoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de PortaDoBanco')
  return banco
}
