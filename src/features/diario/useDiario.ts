import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'

import { dateOf, type IsoDate } from '@/domain/date'
import { groupByDay } from '@/domain/diary'
import type { Entry, EntryType } from '@/domain/entry'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

export type Filtro = { tipo: EntryType | null; aguardando: boolean }

const SEM_FILTRO: Filtro = { tipo: null, aguardando: false }

/** Os registros que passam pelos filtros. Lê de novo a cada volta para a tela. */
export function useDiario() {
  const { id: perfilId } = usePerfil()
  const { registros } = useRepositorios()
  const [filtro, setFiltro] = useState(SEM_FILTRO)
  const [lido, setLido] = useState<{ registros: Entry[]; hoje: IsoDate; filtro: Filtro } | null>(
    null,
  )
  const [naoLeu, setNaoLeu] = useState(false)
  const ultimaLeitura = useRef(0)

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    // Uma leitura mais antiga que termine depois não pode mostrar o filtro anterior.
    const valeAinda = () => leitura === ultimaLeitura.current
    try {
      const lista = await registros.listar(perfilId, {
        tipo: filtro.tipo ?? undefined,
        aguardandoResposta: filtro.aguardando || undefined,
      })
      if (!valeAinda()) return
      setLido({ registros: lista, hoje: dateOf(new Date()), filtro })
      setNaoLeu(false)
    } catch {
      if (!valeAinda()) return
      setLido(null)
      setNaoLeu(true)
    }
  }, [filtro, perfilId, registros])

  useFocusEffect(
    useCallback(() => {
      void ler()
    }, [ler]),
  )

  const dias = useMemo(
    () =>
      groupByDay(lido?.registros ?? []).map((dia) => ({
        ...dia,
        data: dia.entries,
        dia: dia.date,
      })),
    [lido],
  )

  return {
    filtro,
    filtrar: (mudanca: Partial<Filtro>) => setFiltro((atual) => ({ ...atual, ...mudanca })),
    limpar: () => setFiltro(SEM_FILTRO),
    lido,
    dias,
    naoLeu,
    ler,
  }
}
