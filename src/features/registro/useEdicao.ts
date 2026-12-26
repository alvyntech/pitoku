import { useEffect, useRef, useState } from 'react'

import {
  dadosDaEdicao,
  edicaoDoRegistro,
  respostaAntesDaConversa,
  type Edicao,
} from '@/domain/edicao'
import { horasValidas, pede } from '@/domain/rascunho'
import { mesmosDados, type Registro } from '@/domain/registro'
import { useRepositorios } from '@/features/banco/useRepositorios'
import type { Problema } from './useRascunho'

/** Nulo no `original` quando o registro não está mais no diário. */
type Estado = { original: Registro; edicao: Edicao } | { original: null }

/**
 * O registro que está sendo corrigido. O diário só muda ao guardar: se o app fechar antes, o registro
 * continua como estava.
 */
export function useEdicao(id: string) {
  const { registros } = useRepositorios()
  const [estado, setEstado] = useState<Estado | null>(null)
  const [naoLeu, setNaoLeu] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const [problema, setProblema] = useState<Problema | 'respostaAntes' | null>(null)
  const [guardando, setGuardando] = useState(false)
  const ocupado = useRef(false)

  useEffect(() => {
    let montado = true
    registros.porId(id).then(
      (original) => {
        if (!montado) return
        setNaoLeu(false)
        setEstado(original ? { original, edicao: edicaoDoRegistro(original) } : { original })
      },
      () => montado && setNaoLeu(true),
    )
    return () => {
      montado = false
    }
  }, [registros, id, tentativa])

  function mudar(mudancas: Partial<Edicao>) {
    if (ocupado.current) return
    setProblema(null)
    setEstado((atual) =>
      atual?.original ? { ...atual, edicao: { ...atual.edicao, ...mudancas } } : atual,
    )
  }

  /** Diz se o registro mudou, ou nulo quando algo impediu. O motivo fica em `problema`. */
  async function guardar(): Promise<'mudou' | 'igual' | null> {
    // Dois toques seguidos não criam duas versões.
    if (!estado?.original || ocupado.current) return null
    const { original, edicao } = estado
    if (pede(edicao, 'horasFora') && !horasValidas(edicao.horasFora)) {
      setProblema('horas')
      return null
    }
    if (respostaAntesDaConversa(edicao)) {
      setProblema('respostaAntes')
      return null
    }
    ocupado.current = true
    setGuardando(true)
    setProblema(null)
    let motivo: Problema = 'naoGuardou'
    try {
      if (
        edicao.tipo === 'dia_completo' &&
        (await registros.temDiaCompleto(original.perfilId, edicao.data, id))
      ) {
        motivo = 'jaGuardado'
      } else {
        const depois = await registros.editar(id, dadosDaEdicao(edicao))
        return mesmosDados(original, depois) ? 'igual' : 'mudou'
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
