import { useEffect, useRef, useState } from 'react'

import { dataFromEdit, editFromEntry, isReplyBeforeChat, type EntryEdit } from '@/domain/entry-edit'
import { isValidHours, usesField } from '@/domain/draft'
import { sameData, type Entry } from '@/domain/entry'
import { useRepositorios } from '@/features/database/useRepositories'
import type { Problema } from './useDraft'

/** Nulo no `original` quando o registro não está mais no diário. */
type Estado = { original: Entry; edicao: EntryEdit } | { original: null }

/**
 * O registro que está sendo corrigido. O diário só muda ao guardar: se o app fechar antes, o registro
 * continua como estava.
 */
export function useEdicao(id: string) {
  const { entries: registros } = useRepositorios()
  const [estado, setEstado] = useState<Estado | null>(null)
  const [naoLeu, setNaoLeu] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const [problema, setProblema] = useState<Problema | 'respostaAntes' | null>(null)
  const [guardando, setGuardando] = useState(false)
  const ocupado = useRef(false)

  useEffect(() => {
    let montado = true
    registros.byId(id).then(
      (original) => {
        if (!montado) return
        setNaoLeu(false)
        setEstado(original ? { original, edicao: editFromEntry(original) } : { original })
      },
      () => montado && setNaoLeu(true),
    )
    return () => {
      montado = false
    }
  }, [registros, id, tentativa])

  function mudar(mudancas: Partial<EntryEdit>) {
    if (ocupado.current) return
    setProblema(null)
    setEstado((atual) =>
      atual?.original ? { ...atual, edicao: { ...atual.edicao, ...mudancas } } : atual,
    )
  }

  /** Diz se o registro mudou, ou nulo quando algo impediu. O motivo fica em `problem`. */
  async function guardar(): Promise<'mudou' | 'igual' | null> {
    // Dois toques seguidos não criam duas versões.
    if (!estado?.original || ocupado.current) return null
    const { original, edicao } = estado
    if (usesField(edicao, 'hoursOut') && !isValidHours(edicao.hoursOut)) {
      setProblema('horas')
      return null
    }
    if (isReplyBeforeChat(edicao)) {
      setProblema('respostaAntes')
      return null
    }
    ocupado.current = true
    setGuardando(true)
    setProblema(null)
    let motivo: Problema = 'naoGuardou'
    try {
      if (
        edicao.type === 'full_day' &&
        (await registros.hasFullDay(original.profileId, edicao.date, id))
      ) {
        motivo = 'jaGuardado'
      } else {
        const depois = await registros.edit(id, dataFromEdit(edicao))
        return sameData(original, depois) ? 'igual' : 'mudou'
      }
    } catch {
      // Nada mudou no diário, e o que a pessoa escreveu continua na tela.
    }
    ocupado.current = false
    setGuardando(false)
    setProblema(motivo)
    return null
  }

  return {
    estado,
    naoLeu: estado === null && naoLeu,
    lerDeNovo: () => setTentativa((anterior) => anterior + 1),
    problema,
    guardando,
    mudar,
    guardar,
  }
}
