import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { RemovedEntry } from '@/data/repositories/entries'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Support } from '@/domain/plan'
import type { Entry, EntryVersion } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'

type Loaded = { entry: Entry | null; versions: EntryVersion[]; supports: Support[] }
type Failure = 'loadFailed' | 'markFailed' | 'undoFailed' | 'removeFailed' | 'restoreFailed'
type Notice = 'checked' | 'undone' | 'edited' | 'removed' | 'restored'

const MISSING: Loaded = { entry: null, versions: [], supports: [] }

/**
 * Um registro, as versões anteriores e o que dá para fazer com ele.
 *
 * Apagar tira tudo do banco na hora. O que saiu fica só aqui, na memória, até a pessoa sair da tela
 * ou fechar o aviso. Assim, se o app fechar antes disso, também não resta nada a apagar depois.
 */
export function useEntry(id: string) {
  const { entries, supports } = useRepositories()
  const router = useRouter()
  // A tela de editar volta para cá com isto quando guardou uma mudança.
  const { edited } = useLocalSearchParams<{ edited?: string }>()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [removed, setRemoved] = useState<RemovedEntry | null>(null)
  const [today, setToday] = useState(() => dateOf(new Date()))
  const writing = useRef(false)
  const lastLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // Uma leitura mais antiga que termine depois não pode trazer de volta o que já mudou.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const entry = await entries.byId(id)
      const next = entry
        ? {
            entry,
            versions: await entries.versions(id),
            // Com os arquivados: mesmo assim, foram eles que ajudaram.
            supports: await supports.list(entry.profileId),
          }
        : MISSING
      if (!isCurrent()) return
      setLoaded(next)
      setFailure(null)
    } catch {
      if (isCurrent()) setFailure('loadFailed')
    }
  }, [supports, id, entries])

  const closeNotice = useCallback(() => {
    setNotice(null)
    setRemoved(null)
    setFailure((current) => (current === 'loadFailed' ? current : null))
  }, [])

  // Ao voltar da edição, o registro mudou. Ao sair, o aviso e o Desfazer perdem o sentido.
  useFocusEffect(
    useCallback(() => {
      void load()
      return closeNotice
    }, [closeNotice, load]),
  )

  useEffect(() => {
    if (!edited) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice('edited')
    // Sem isto, refazer a tela mais tarde confirmaria de novo.
    router.setParams({ edited: undefined })
  }, [edited, router])

  // Quem volta ao app no dia seguinte marca a resposta com o dia certo.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateOf(new Date()))
    })
    return () => subscription.remove()
  }, [])

  /** O registro saiu do banco. Nenhuma leitura pode dizer o contrário, nem a que está no meio. */
  function clearScreen() {
    lastLoad.current++
    setLoaded(MISSING)
    setFailure(null)
  }

  /** Uma escrita por vez: dois toques seguidos não criam duas versões. */
  async function write(
    action: () => Promise<unknown>,
    done: Notice,
    onFailure: Failure,
    refresh: () => void | Promise<void> = load,
  ) {
    if (writing.current) return
    writing.current = true
    setFailure(null)
    try {
      await action()
      setNotice(done)
      await refresh()
    } catch {
      setFailure(onFailure)
    } finally {
      writing.current = false
    }
  }

  return {
    loaded,
    today,
    failure,
    notice,
    canRestore: removed !== null,
    closeNotice,
    load,
    markReplied: (repliedOn: IsoDate) =>
      write(() => entries.edit(id, { repliedOn }), 'checked', 'markFailed'),
    undoReply: () => write(() => entries.edit(id, { waiting: true }), 'undone', 'undoFailed'),
    remove: () =>
      write(
        async () => setRemoved(await entries.remove(id)),
        'removed',
        'removeFailed',
        clearScreen,
      ),
    restore: () =>
      write(
        async () => {
          if (!removed) return
          await entries.restore(removed)
          setRemoved(null)
          // Até a leitura terminar, a tela não sabe o que há no banco.
          setLoaded(null)
        },
        'restored',
        'restoreFailed',
      ),
  }
}
