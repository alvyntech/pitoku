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

// An unexpected error also becomes a screen with an explanation, not an empty screen.
const openSafely = (): Promise<OpenResult<Database>> =>
  openDatabase().catch(() => ({ type: 'failure', failure: 'unreadable-database' }))

const isErasePending = (opening: OpenResult<Database> | null) =>
  opening?.type === 'failure' && opening.failure === 'erase-incomplete'

type Props = {
  children: ReactNode
  /** After each attempt to open, which may have finished erasing everything. */
  onOpen?: () => void
}

const notifyWithSystem = ({ title, message }: Notice) => Alert.alert(title, message)

/**
 * Shows the app only with the database open and encrypted. If it does not open, explains why, and
 * only erases what does not open after the family confirms twice.
 */
export function DatabaseGate({ children, onOpen }: Props) {
  const [opening, setOpening] = useState<OpenResult<Database> | null>(null)
  const [retrying, setRetrying] = useState(false)
  const [erasing, setErasing] = useState(false)
  const { erase, database: texts, backup: backupTexts } = useTexts()
  /**
   * A backup already checked, waiting for the empty diary. If the app closes first, the family
   * brings it again.
   */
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

  /**
   * Opens and, if there was a request to erase, says how it ended. The backup goes in before the
   * screens read.
   */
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
    // Also applies if the new diary does not open.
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
   * One request at a time, and only for the diary that was on the screen when it was made. A second
   * system prompt, answered later, would erase the diary that the first one had just created.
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
    // Uses a system alert, because the screen that erased is already gone.
    if (notice) notifyWithSystem(notice)
  }

  const eraseAll: EraseAllFn = (onStart) => ifCurrent(() => eraseAndReopen(null, onStart))

  const startOver: StartOverFn = (backup, stillWontOpen) =>
    ifCurrent(async () => {
      if (await stillWontOpen()) await eraseAndReopen(backup)
    })

  // The failure may have been temporary, or may now be another one, where erasing is not the way
  // out.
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
        // Another failure, another screen: an open sheet does not come back on its own.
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
 * Erases the diary, the key, the chosen appearance and the temporary files, and starts over with an
 * empty diary. Ask before calling. Rejects only if it did not even start, and in that case nothing
 * was erased. `onStart` runs right before all the screens go away.
 */
export function useEraseAll(): EraseAllFn {
  const eraseAll = use(EraseContext)
  if (!eraseAll) throw new Error('useEraseAll must be used inside DatabaseGate')
  return eraseAll
}

/**
 * For when the database opens but the diary cannot be read. Erases everything and starts another
 * one, with the backup or empty. `stillWontOpen` runs first: if it answers `false`, nothing is
 * erased. Ask before calling.
 */
export function useStartOver(): StartOverFn {
  const startOver = use(StartOverContext)
  if (!startOver) throw new Error('useStartOver must be used inside DatabaseGate')
  return startOver
}

/** The open database. Only works inside `DatabaseGate`. */
export function useDatabase(): Database {
  const database = use(DatabaseContext)
  if (!database) throw new Error('useDatabase must be used inside DatabaseGate')
  return database
}
