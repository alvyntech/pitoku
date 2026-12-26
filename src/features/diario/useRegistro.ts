import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { dataDe, type Data } from '@/domain/data'
import type { DadosDoRegistro, Registro } from '@/domain/registro'
import { useRepositorios } from '@/features/banco/useRepositorios'

type Lido = { registro: Registro | null; apoio: string | null }
type Falha = 'naoLeu' | 'naoMarcou' | 'naoDesfez'

/** Um registro, o texto do apoio dele e a resposta da escola, com Desfazer. */
export function useRegistro(id: string) {
  const { registros, apoios } = useRepositorios()
  const [lido, setLido] = useState<Lido | null>(null)
  const [falha, setFalha] = useState<Falha | null>(null)
  const [aviso, setAviso] = useState<'marcada' | 'desfeito' | null>(null)
  const [hoje, setHoje] = useState(() => dataDe(new Date()))
  const escrevendo = useRef(false)

  const ler = useCallback(async () => {
    try {
      const registro = await registros.porId(id)
      const apoioId = registro?.apoioId
      // O apoio pode estar arquivado. Mesmo assim, foi ele que ajudou.
      const apoio = apoioId
        ? (await apoios.listar(registro.perfilId)).find((item) => item.id === apoioId)
        : undefined
      setLido({ registro, apoio: apoio?.texto ?? null })
      setFalha(null)
    } catch {
      setFalha('naoLeu')
    }
  }, [apoios, id, registros])

  useEffect(() => {
    // O estado só muda depois que o banco responde.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void ler()
  }, [ler])

  // Quem volta ao app no dia seguinte marca a resposta com o dia certo.
  useEffect(() => {
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') setHoje(dataDe(new Date()))
    })
    return () => escuta.remove()
  }, [])

  /** Uma escrita por vez: dois toques seguidos não criam duas versões. */
  async function mudar(
    mudancas: Partial<DadosDoRegistro>,
    feito: NonNullable<typeof aviso>,
    seFalhar: Falha,
  ) {
    if (escrevendo.current) return
    escrevendo.current = true
    setFalha(null)
    try {
      const registro = await registros.editar(id, mudancas)
      setLido((atual) => ({ apoio: atual?.apoio ?? null, registro }))
      setAviso(feito)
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
    fecharAviso: () => {
      setAviso(null)
      setFalha(null)
    },
    ler,
    marcarRespondida: (respondidaEm: Data) => mudar({ respondidaEm }, 'marcada', 'naoMarcou'),
    desfazer: () => mudar({ aguardandoResposta: true }, 'desfeito', 'naoDesfez'),
  }
}
