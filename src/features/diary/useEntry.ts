import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { RemovedEntry } from '@/data/repositories/entries'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Support } from '@/domain/plan'
import type { Entry, EntryVersion } from '@/domain/entry'
import { useRepositorios } from '@/features/database/useRepositories'

type Lido = { registro: Entry | null; versoes: EntryVersion[]; apoios: Support[] }
type Falha = 'naoLeu' | 'markFailed' | 'undoFailed' | 'removeFailed' | 'restoreFailed'
type Aviso = 'checked' | 'undone' | 'edited' | 'removed' | 'restored'

const AUSENTE: Lido = { registro: null, versoes: [], apoios: [] }

/**
 * Um registro, as versões anteriores e o que dá para fazer com ele.
 *
 * Apagar tira tudo do banco na hora. O que saiu fica só aqui, na memória, até a pessoa sair da tela
 * ou fechar o aviso. Assim, se o app fechar antes disso, também não resta nada a apagar depois.
 */
export function useRegistro(id: string) {
  const { entries: registros, supports: apoios } = useRepositorios()
  const router = useRouter()
  // A tela de editar volta para cá com isto quando guardou uma mudança.
  const { editado } = useLocalSearchParams<{ editado?: string }>()
  const [lido, setLido] = useState<Lido | null>(null)
  const [falha, setFalha] = useState<Falha | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [apagado, setApagado] = useState<RemovedEntry | null>(null)
  const [hoje, setHoje] = useState(() => dateOf(new Date()))
  const escrevendo = useRef(false)
  const ultimaLeitura = useRef(0)

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    // Uma leitura mais antiga que termine depois não pode trazer de volta o que já mudou.
    const valeAinda = () => leitura === ultimaLeitura.current
    try {
      const registro = await registros.byId(id)
      const novo = registro
        ? {
            registro,
            versoes: await registros.versions(id),
            // Com os arquivados: mesmo assim, foram eles que ajudaram.
            apoios: await apoios.list(registro.profileId),
          }
        : AUSENTE
      if (!valeAinda()) return
      setLido(novo)
      setFalha(null)
    } catch {
      if (valeAinda()) setFalha('naoLeu')
    }
  }, [apoios, id, registros])

  const fecharAviso = useCallback(() => {
    setAviso(null)
    setApagado(null)
    setFalha((atual) => (atual === 'naoLeu' ? atual : null))
  }, [])

  // Ao voltar da edição, o registro mudou. Ao sair, o aviso e o Desfazer perdem o sentido.
  useFocusEffect(
    useCallback(() => {
      void ler()
      return fecharAviso
    }, [fecharAviso, ler]),
  )

  useEffect(() => {
    if (!editado) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAviso('edited')
    // Sem isto, refazer a tela mais tarde confirmaria de novo.
    router.setParams({ editado: undefined })
  }, [editado, router])

  // Quem volta ao app no dia seguinte marca a resposta com o dia certo.
  useEffect(() => {
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') setHoje(dateOf(new Date()))
    })
    return () => escuta.remove()
  }, [])

  /** O registro saiu do banco. Nenhuma leitura pode dizer o contrário, nem a que está no meio. */
  function tirarDaTela() {
    ultimaLeitura.current++
    setLido(AUSENTE)
    setFalha(null)
  }

  /** Uma escrita por vez: dois toques seguidos não criam duas versões. */
  async function escrever(
    acao: () => Promise<unknown>,
    feito: Aviso,
    seFalhar: Falha,
    atualizar: () => void | Promise<void> = ler,
  ) {
    if (escrevendo.current) return
    escrevendo.current = true
    setFalha(null)
    try {
      await acao()
      setAviso(feito)
      await atualizar()
    } catch {
      setFalha(seFalhar)
    } finally {
      escrevendo.current = false
    }
  }

  return {
    lido,
    hoje,
    falha,
    aviso,
    podeDevolver: apagado !== null,
    fecharAviso,
    ler,
    marcarRespondida: (respondidaEm: IsoDate) =>
      escrever(() => registros.edit(id, { repliedOn: respondidaEm }), 'checked', 'markFailed'),
    desfazerResposta: () =>
      escrever(() => registros.edit(id, { waiting: true }), 'undone', 'undoFailed'),
    apagar: () =>
      escrever(
        async () => setApagado(await registros.remove(id)),
        'removed',
        'removeFailed',
        tirarDaTela,
      ),
    devolver: () =>
      escrever(
        async () => {
          if (!apagado) return
          await registros.restore(apagado)
          setApagado(null)
          // Até a leitura terminar, a tela não sabe o que há no banco.
          setLido(null)
        },
        'restored',
        'restoreFailed',
      ),
  }
}
