import { createContext, use, useEffect, useState, type ReactNode } from 'react'

import type { Abertura } from '@/data/banco/abertura'
import { abrirBanco, type Banco } from '@/data/banco/banco'
import { TelaBancoIndisponivel } from './TelaBancoIndisponivel'

const ContextoDoBanco = createContext<Banco | null>(null)

// Um erro fora dos casos previstos também vira uma tela com explicação, e não uma tela vazia.
const abrirSemRejeitar = (): Promise<Abertura<Banco>> =>
  abrirBanco().catch(() => ({ tipo: 'falha', falha: 'banco-ilegivel' }))

/** Só mostra o app com o banco aberto e cifrado. Se não abrir, explica e não apaga nada. */
export function PortaDoBanco({ children }: { children: ReactNode }) {
  const [abertura, setAbertura] = useState<Abertura<Banco> | null>(null)
  const [tentando, setTentando] = useState(false)

  useEffect(() => {
    let montado = true
    void abrirSemRejeitar().then((resultado) => {
      if (montado) setAbertura(resultado)
    })
    return () => {
      montado = false
    }
  }, [])

  async function tentarDeNovo() {
    setTentando(true)
    setAbertura(await abrirSemRejeitar())
    setTentando(false)
  }

  if (abertura === null) return null

  if (abertura.tipo === 'falha') {
    return (
      <TelaBancoIndisponivel
        falha={abertura.falha}
        tentando={tentando}
        aoTentarDeNovo={() => void tentarDeNovo()}
      />
    )
  }

  return <ContextoDoBanco value={abertura.banco}>{children}</ContextoDoBanco>
}

/** O banco aberto. Só funciona dentro de `PortaDoBanco`. */
export function useBanco(): Banco {
  const banco = use(ContextoDoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de PortaDoBanco')
  return banco
}
