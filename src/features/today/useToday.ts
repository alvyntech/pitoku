import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react'
import { AppState } from 'react-native'

import type { RemovedEntry } from '@/data/repositories/entries'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'

const RECENT_COUNT = 3

type Notice =
  | { type: 'saved'; entry: Entry }
  | { type: 'alreadySaved'; date: IsoDate }
  /** O que saiu do banco fica só aqui, na memória, até o aviso fechar ou outro registro ser guardado. */
  | { type: 'undone'; removed: RemovedEntry }
  | { type: 'restored' }
type Failure = 'loadFailed' | 'alreadySaved' | 'saveFailed' | 'undoFailed' | 'restoreFailed'
type Lists = { waiting: Entry[]; recent: Entry[] }

const currentDay = () => dateOf(new Date())

/** O dia escolhido, os registros da tela Hoje e o Dia completo, que é guardado sem formulário. */
export function useToday() {
  const { id: profileId } = useProfile()
  const { entries } = useRepositories()
  const [day, setDay] = useState<{ today: IsoDate; selected: IsoDate | null }>(() => ({
    today: currentDay(),
    selected: null,
  }))
  const [lists, setLists] = useState<Lists | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const lastLoad = useRef(0)
  const saving = useRef(false)
  const date = day.selected ?? day.today
  // O formulário volta para cá com o id do que guardou.
  const { saved } = useLocalSearchParams<{ saved?: string }>()
  const router = useRouter()

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // Uma leitura mais antiga que termine depois não pode trazer de volta o que já mudou.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const [waiting, recent] = await Promise.all([
        entries.list(profileId, { waiting: true }),
        entries.list(profileId, { limit: RECENT_COUNT }),
      ])
      if (!isCurrent()) return
      setLists({ waiting, recent })
      setFailure((current) => (current === 'loadFailed' ? null : current))
    } catch {
      if (isCurrent()) setFailure('loadFailed')
    }
  }, [profileId, entries])

  /** O erro de leitura fica: quem o tira é uma leitura que dê certo. */
  const closeNotice = useCallback(() => {
    setNotice(null)
    setFailure((current) => (current === 'loadFailed' ? current : null))
  }, [])

  /** Se o dia virou, a data escolhida antes não vale mais. */
  const refresh = useCallback(() => {
    const today = currentDay()
    setDay((current) => (current.today === today ? current : { today, selected: null }))
    void load()
  }, [load])

  // Ao voltar para a tela, outra pode ter mudado os registros. Ao sair, o aviso perde o sentido.
  useFocusEffect(
    useCallback(() => {
      let midnight: ReturnType<typeof setTimeout>
      const waitForMidnight = () => {
        const now = new Date()
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        midnight = setTimeout(() => {
          refresh()
          waitForMidnight()
        }, tomorrow.getTime() - now.getTime())
      }
      refresh()
      waitForMidnight()
      return () => {
        clearTimeout(midnight)
        closeNotice()
      }
    }, [refresh, closeNotice]),
  )

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => subscription.remove()
  }, [refresh])

  useEffect(() => {
    if (!saved) return
    let mounted = true
    entries.byId(saved).then(
      (entry) => {
        if (!mounted) return
        if (entry) setNotice({ type: 'saved', entry })
        // Sem isto, refazer a tela mais tarde confirmaria de novo.
        router.setParams({ saved: undefined })
      },
      () => undefined, // Já está guardado. Só o aviso não aparece.
    )
    return () => {
      mounted = false
    }
  }, [saved, entries, router])

  /** Uma escrita por vez: dois toques seguidos não guardam o mesmo dia duas vezes. */
  async function write(onFailure: Failure, action: () => Promise<SetStateAction<Notice | null>>) {
    if (saving.current) return
    saving.current = true
    setFailure(null)
    try {
      setNotice(await action())
      await load()
    } catch {
      setFailure(onFailure)
    } finally {
      saving.current = false
    }
  }

  const saveFullDay = () =>
    write('saveFailed', async () => {
      if (await entries.hasFullDay(profileId, date)) {
        if (notice?.type !== 'undone') return { type: 'alreadySaved', date }
        // Nada foi guardado: o Trazer de volta continua, e a mensagem aparece junto dele.
        setFailure('alreadySaved')
        return (current) => current
      }
      const entry = await entries.create(profileId, { type: 'full_day', date })
      return { type: 'saved', entry }
    })

  const undo = (entry: Entry) =>
    write('undoFailed', async () => ({
      type: 'undone',
      removed: await entries.remove(entry.id),
    }))

  const restore = (removed: RemovedEntry) =>
    write('restoreFailed', async () => {
      await entries.restore(removed)
      return { type: 'restored' }
    })

  return {
    date,
    today: day.today,
    selectDate: (selected: IsoDate) =>
      setDay(({ today }) => ({ today, selected: selected < today ? selected : null })),
    lists,
    notice,
    closeNotice,
    failure,
    load,
    saveFullDay,
    undo,
    restore,
  }
}
