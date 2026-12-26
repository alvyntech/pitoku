import { createContext, Fragment, use, useEffect, useState, type ReactNode } from 'react'

import type { Perfil } from '@/domain/perfil'
import { TelaBancoIndisponivel } from '@/features/banco/TelaBancoIndisponivel'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { BoasVindasComCopia } from '@/features/copia/BoasVindasComCopia'

const ContextoDoPerfil = createContext<Perfil | null>(null)
const ContextoDeRecarregar = createContext<(() => void) | null>(null)

type Leitura = { tipo: 'lida'; perfil: Perfil | null; tentativa: number } | { tipo: 'falha' }

/** Só mostra o app quando há um perfil. Sem nenhum, mostra as boas-vindas. */
export function PortaDoPerfil({ children }: { children: ReactNode }) {
  const { perfis } = useRepositorios()
  const [leitura, setLeitura] = useState<Leitura | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const [tentando, setTentando] = useState(false)

  useEffect(() => {
    let montado = true
    const terminar = (resultado: Leitura) => {
      if (!montado) return
      setLeitura(resultado)
      setTentando(false)
    }
    perfis.atual().then(
      (perfil) => terminar({ tipo: 'lida', perfil, tentativa }),
      () => terminar({ tipo: 'falha' }),
    )
    return () => {
      montado = false
    }
  }, [perfis, tentativa])

  const recarregar = () => setTentativa((anterior) => anterior + 1)

  if (leitura === null) return null

  // Uma falha não é “sem perfil”: as boas-vindas criariam outro diário por cima do que já existe.
  if (leitura.tipo === 'falha') {
    return (
      <TelaBancoIndisponivel
        falha="banco-ilegivel"
        tentando={tentando}
        aoTentarDeNovo={() => {
          setTentando(true)
          recarregar()
        }}
      />
    )
  }

  if (leitura.perfil === null) {
    return (
      <BoasVindasComCopia
        aoCriar={async (dados) =>
          setLeitura({ tipo: 'lida', perfil: await perfis.criar(dados), tentativa })
        }
        aoRestaurar={recarregar}
      />
    )
  }

  return (
    <ContextoDeRecarregar value={recarregar}>
      <ContextoDoPerfil value={leitura.perfil}>
        {/* Depois de trocar o diário, as telas abertas são refeitas: nenhuma fica com os dados antigos. */}
        <Fragment key={leitura.tentativa}>{children}</Fragment>
      </ContextoDoPerfil>
    </ContextoDeRecarregar>
  )
}

/** O perfil do diário aberto. Só funciona dentro de `PortaDoPerfil`. */
export function usePerfil(): Perfil {
  const perfil = use(ContextoDoPerfil)
  if (!perfil) throw new Error('usePerfil precisa estar dentro de PortaDoPerfil')
  return perfil
}

/** Lê tudo de novo. Chame depois de trocar o diário inteiro por outro. */
export function useRecarregarDiario(): () => void {
  const recarregar = use(ContextoDeRecarregar)
  if (!recarregar) throw new Error('useRecarregarDiario precisa estar dentro de PortaDoPerfil')
  return recarregar
}
