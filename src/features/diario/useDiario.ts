import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'

import { dataDe, type Data } from '@/domain/data'
import { agruparPorDia } from '@/domain/diario'
import type { Registro, TipoDeRegistro } from '@/domain/registro'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

export type Filtro = { tipo: TipoDeRegistro | null; aguardando: boolean }

const SEM_FILTRO: Filtro = { tipo: null, aguardando: false }

/** Os registros que passam pelos filtros. Lê de novo a cada volta para a tela. */
export function useDiario() {
  const { id: perfilId } = usePerfil()
  const { registros } = useRepositorios()
  const [filtro, setFiltro] = useState(SEM_FILTRO)
  const [lido, setLido] = useState<{ registros: Registro[]; hoje: Data; filtro: Filtro } | null>(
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
      setLido({ registros: lista, hoje: dataDe(new Date()), filtro })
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
      agruparPorDia(lido?.registros ?? []).map((dia) => ({
        ...dia,
        data: dia.registros,
        dia: dia.data,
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
