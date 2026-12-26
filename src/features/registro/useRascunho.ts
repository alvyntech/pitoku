import { useEffect, useRef, useState } from 'react'

import type { Data } from '@/domain/data'
import {
  horasValidas,
  novoRascunho,
  pede,
  registroDoRascunho,
  type Rascunho,
} from '@/domain/rascunho'
import type { Registro, TipoDeRegistro } from '@/domain/registro'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { criarGravador } from './gravador'

export type Problema = 'horas' | 'jaGuardado' | 'naoGuardou'

/** `rascunho` é nulo enquanto falta escolher o tipo. */
type Estado = { rascunho: Rascunho | null; recuperado: boolean }

/** O registro que está sendo escrito: começa do que ficou no banco ou, sem isso, do tipo pedido. */
export function useRascunho(tipo: TipoDeRegistro | null, data: Data, hoje: Data) {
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
          return setEstado({ rascunho: tipo && novoRascunho(tipo, data), recuperado: false })
        }
        // O relógio do aparelho pode ter voltado, e o calendário só vai até hoje.
        const rascunho = { ...lido, data: lido.data < hoje ? lido.data : hoje }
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

  function mudar(mudancas: Partial<Rascunho>) {
    if (!rascunho || ocupado.current) return
    const novo = { ...rascunho, ...mudancas }
    setProblema(null)
    // O aviso de rascunho recuperado continua: sumir ao digitar mudaria tudo de lugar.
    setEstado({ rascunho: novo, recuperado: estado?.recuperado ?? false })
    gravador.guardar(novo)
  }

  function escolherTipo(escolhido: TipoDeRegistro) {
    if (rascunho) mudar({ tipo: escolhido })
    else setEstado({ rascunho: novoRascunho(escolhido, data), recuperado: false })
  }

  function descartar() {
    gravador.parar()
    // Se falhar, o rascunho aparece na próxima vez, e a pessoa pode descartar de novo.
    void rascunhos.apagar(perfilId).catch(() => undefined)
  }

  function comecarOutro() {
    descartar()
    setProblema(null)
    setEstado({ rascunho: tipo && novoRascunho(tipo, data), recuperado: false })
  }

  /** Devolve o registro, ou nulo quando algo impediu. O motivo fica em `problema`. */
  async function guardar(): Promise<Registro | null> {
    // Dois toques seguidos não guardam duas vezes.
    if (!rascunho || ocupado.current) return null
    if (pede(rascunho, 'horasFora') && !horasValidas(rascunho.horasFora)) {
      setProblema('horas')
      return null
    }
    ocupado.current = true
    setGuardando(true)
    setProblema(null)
    let motivo: Problema = 'naoGuardou'
    try {
      if (
        rascunho.tipo === 'dia_completo' &&
        (await registros.temDiaCompleto(perfilId, rascunho.data))
      ) {
        motivo = 'jaGuardado'
      } else {
        gravador.parar()
        const novo = registroDoRascunho(rascunho)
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
