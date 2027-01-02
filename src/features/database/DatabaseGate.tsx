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
import { useTexts } from '@/features/region/RegionProvider'
import { ErasingScreen } from './ErasingScreen'
import { DatabaseUnavailableScreen } from './DatabaseUnavailableScreen'

type EraseAllFn = (onStart: () => void) => Promise<void>
type StartOverFn = (
  backup: CheckedDiary | null,
  stillWontOpen: () => Promise<boolean>,
) => Promise<void>
type Notice = { title: string; message: string }

const DatabaseContext = createContext<Database | null>(null)
const EraseContext = createContext<EraseAllFn | null>(null)
const StartOverContext = createContext<StartOverFn | null>(null)

// Um erro fora dos casos previstos também vira uma tela com explicação, e não uma tela vazia.
const openSafely = (): Promise<OpenResult<Database>> =>
  openDatabase().catch(() => ({ type: 'failure', failure: 'unreadable-database' }))

const isErasePending = (opening: OpenResult<Database> | null) =>
  opening?.type === 'failure' && opening.failure === 'erase-incomplete'

type Props = {
  children: ReactNode
  /** Depois de cada tentativa de abrir, que pode ter terminado de apagar tudo. */
  onOpen?: () => void
}

const notifyWithSystem = ({ title, message }: Notice) => Alert.alert(title, message)

/**
 * Só mostra o app com o banco aberto e cifrado. Se não abrir, explica, e só apaga o que não abre depois
 * de duas confirmações da família.
 */
export function DatabaseGate({ children, onOpen }: Props) {
  const [opening, setOpening] = useState<OpenResult<Database> | null>(null)
  const [retrying, setRetrying] = useState(false)
  const [erasing, setErasing] = useState(false)
  const { erase, database: texts, backup: backupTexts } = useTexts()
  /** Uma cópia já conferida, à espera do diário vazio. Se o app fechar antes, a família a traz de novo. */
  const [pendingBackup, setPendingBackup] = useState<CheckedDiary | null>(null)
  const currentOpening = useRef<OpenResult<Database> | null>(null)
  const requestInProgress = useRef(false)

  function finishOpening(result: OpenResult<Database>) {
    currentOpening.current = result
    setOpening(result)
    onOpen?.()
  }
  const onFirstOpen = useEffectEvent(finishOpening)

  useEffect(() => {
    let mounted = true
    void openSafely().then((result) => {
      if (mounted) onFirstOpen(result)
    })
    return () => {
      mounted = false
    }
  }, [])

  async function retry() {
    const wasErasePending = isErasePending(opening)
    setRetrying(true)
    const notice = await reopen(wasErasePending, pendingBackup)
    setRetrying(false)
    if (notice) notifyWithSystem(notice)
  }

  /** Abre e, se havia um pedido de apagar, diz como ele terminou. A cópia entra antes de as telas lerem. */
  async function reopen(
    finishesErase: boolean,
    backup: CheckedDiary | null,
  ): Promise<Notice | null> {
    const result = await openSafely()
    const notice = await eraseNotice(result, finishesErase, backup)
    setPendingBackup(result.type === 'failure' ? backup : null)
    finishOpening(result)
    return notice
  }

  async function eraseNotice(
    result: OpenResult<Database>,
    finishesErase: boolean,
    backup: CheckedDiary | null,
  ): Promise<Notice | null> {
    if (isErasePending(result)) return null
    // Vale também se o diário novo não abrir.
    if (!backup) return finishesErase ? erase.erased : null
    if (result.type === 'failure') return null
    try {
      await replaceDiary(result.database, backup)
      return backupTexts.restore.restored
    } catch {
      return texts.restoreFailed
    }
  }

  /**
   * Um pedido por vez, e só para o diário que estava na tela quando ele foi feito. Uma segunda pergunta
   * do sistema, respondida mais tarde, apagaria o diário que a primeira acabou de criar.
   */
  async function ifCurrent(request: () => Promise<void>) {
    if (requestInProgress.current || opening !== currentOpening.current) return
    requestInProgress.current = true
    try {
      await request()
    } finally {
      requestInProgress.current = false
    }
  }

  async function eraseAndReopen(backup: CheckedDiary | null, onStart?: () => void) {
    await requestErase()
    onStart?.()
    setErasing(true)
    const notice = await reopen(true, backup)
    setErasing(false)
    // Avisa pelo sistema, porque a tela que apagou já saiu.
    if (notice) notifyWithSystem(notice)
  }

  const eraseAll: EraseAllFn = (onStart) => ifCurrent(() => eraseAndReopen(null, onStart))

  const startOver: StartOverFn = (backup, stillWontOpen) =>
    ifCurrent(async () => {
      if (await stillWontOpen()) await eraseAndReopen(backup)
    })

  // A falha pode ter sido passageira, ou agora ser outra, em que apagar não é a saída.
  async function stillWontOpen(): Promise<boolean> {
    const result = await openSafely()
    if (result.type === 'failure' && canStartOver(result.failure)) return true
    finishOpening(result)
    if (result.type === 'open') notifyWithSystem(texts.opensAgain)
    return false
  }

  if (opening === null) return null
  if (erasing) return <ErasingScreen />

  if (opening.type === 'failure') {
    return (
      <DatabaseUnavailableScreen
        // Outra falha, outra tela: uma folha aberta não volta sozinha.
        key={opening.failure}
        failure={opening.failure}
        afterErase={opening.afterErase}
        hasPendingBackup={pendingBackup !== null}
        retrying={retrying}
        onRetry={() => void retry()}
        onStartOver={(backup) => startOver(backup, stillWontOpen)}
      />
    )
  }

  return (
    <EraseContext value={eraseAll}>
      <StartOverContext value={startOver}>
        <DatabaseContext value={opening.database}>{children}</DatabaseContext>
      </StartOverContext>
    </EraseContext>
  )
}

/**
 * Apaga o diário, a chave, a aparência escolhida e os arquivos temporários e recomeça com um diário
 * vazio. Pergunte antes de chamar. Rejeita só se nem começou, e nesse caso nada foi apagado.
 * `onStart` roda logo antes de todas as telas saírem.
 */
export function useEraseAll(): EraseAllFn {
  const eraseAll = use(EraseContext)
  if (!eraseAll) throw new Error('useApagarTudo precisa estar dentro de PortaDoBanco')
  return eraseAll
}

/**
 * Para quando o banco abre, mas o diário não pode ser lido. Apaga tudo e começa outro, com a cópia ou
 * vazio. `stillWontOpen` roda antes: se responder `false`, nada é apagado. Pergunte antes de chamar.
 */
export function useStartOver(): StartOverFn {
  const startOver = use(StartOverContext)
  if (!startOver) throw new Error('useRecomecar precisa estar dentro de PortaDoBanco')
  return startOver
}

/** O banco aberto. Só funciona dentro de `DatabaseGate`. */
export function useDatabase(): Database {
  const database = use(DatabaseContext)
  if (!database) throw new Error('useBanco precisa estar dentro de PortaDoBanco')
  return database
}
