import { useEffect, useRef, useState } from 'react'

import type { IsoDate } from '@/domain/date'
import { isValidHours, newDraft, usesField, entryFromDraft, type Draft } from '@/domain/draft'
import type { Entry, EntryType } from '@/domain/entry'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { criarGravador } from './gravador'

export type Problema = 'horas' | 'jaGuardado' | 'naoGuardou'

/** `draft` é nulo enquanto falta escolher o tipo. */
type Estado = { rascunho: Draft | null; recuperado: boolean }

/** O registro que está sendo escrito: começa do que ficou no banco ou, sem isso, do tipo pedido. */
export function useRascunho(tipo: EntryType | null, data: IsoDate, hoje: IsoDate) {
  const { id: perfilId } = usePerfil()
  const { rascunhos, registros } = useRepositorios()
  const [gravador] = useState(() => criarGravador(rascunhos, perfilId))
  const [estado, setEstado] = useState<Estado | null>(null)
  const [problema, setProblema] = useState<Problema | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [naoLeu, setNaoLeu] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const ocupado = useRef(false)
  const rascunho = estado?.rascunho ?? null

  useEffect(() => {
    let montado = true
    rascunhos.ler(perfilId).then(
      (lido) => {
        if (!montado) return
        setNaoLeu(false)
        if (!lido) {
          return setEstado({ rascunho: tipo && newDraft(tipo, data), recuperado: false })
        }
        // O relógio do aparelho pode ter voltado, e o calendário só vai até hoje.
        const rascunho = { ...lido, date: lido.date < hoje ? lido.date : hoje }
        gravador.recuperar(rascunho)
        setEstado({ rascunho, recuperado: true })
      },
      // Uma falha não é “sem rascunho”: um formulário vazio gravaria por cima do que já existe.
      () => montado && setNaoLeu(true),
    )
    return () => {
      montado = false
    }
  }, [rascunhos, gravador, perfilId, tipo, data, hoje, tentativa])

  useEffect(() => () => gravador.fechar(), [gravador])

  function mudar(mudancas: Partial<Draft>) {
    if (!rascunho || ocupado.current) return
    const novo = { ...rascunho, ...mudancas }
    setProblema(null)
    // O aviso de rascunho recuperado continua: sumir ao digitar mudaria tudo de lugar.
    setEstado({ rascunho: novo, recuperado: estado?.recuperado ?? false })
    gravador.guardar(novo)
  }

  function escolherTipo(escolhido: EntryType) {
    if (rascunho) mudar({ type: escolhido })
    else setEstado({ rascunho: newDraft(escolhido, data), recuperado: false })
  }

  function descartar() {
    gravador.parar()
    // Se falhar, o rascunho aparece na próxima vez, e a pessoa pode descartar de novo.
    void rascunhos.apagar(perfilId).catch(() => undefined)
  }

  function comecarOutro() {
    descartar()
    setProblema(null)
    setEstado({ rascunho: tipo && newDraft(tipo, data), recuperado: false })
  }

  /** Devolve o registro, ou nulo quando algo impediu. O motivo fica em `problem`. */
  async function guardar(): Promise<Entry | null> {
    // Dois toques seguidos não guardam duas vezes.
    if (!rascunho || ocupado.current) return null
    if (usesField(rascunho, 'hoursOut') && !isValidHours(rascunho.hoursOut)) {
      setProblema('horas')
      return null
    }
    ocupado.current = true
    setGuardando(true)
    setProblema(null)
    let motivo: Problema = 'naoGuardou'
    try {
      if (
        rascunho.type === 'full_day' &&
        (await registros.temDiaCompleto(perfilId, rascunho.date))
      ) {
        motivo = 'jaGuardado'
      } else {
        gravador.parar()
        const novo = entryFromDraft(rascunho)
        return await registros.criar(perfilId, novo, { doRascunho: true })
      }
    } catch {
      // Nada mudou no diário. O rascunho volta a ser gravado abaixo.
    }
    ocupado.current = false
    setGuardando(false)
    setProblema(motivo)
    gravador.guardar(rascunho)
    return null
  }

  return {
    lendo: estado === null,
    naoLeu: estado === null && naoLeu,
    lerDeNovo: () => setTentativa((anterior) => anterior + 1),
    rascunho,
    recuperado: estado?.recuperado ?? false,
    problema,
    guardando,
    mudar,
    escolherTipo,
    descartar,
    comecarOutro,
    guardar,
  }
}
