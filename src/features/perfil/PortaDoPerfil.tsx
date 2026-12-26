import { createContext, use, useEffect, useState, type ReactNode } from 'react'

import type { Perfil } from '@/domain/perfil'
import { TelaBancoIndisponivel } from '@/features/banco/TelaBancoIndisponivel'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { TelaBoasVindas } from '@/features/boas-vindas/TelaBoasVindas'

const ContextoDoPerfil = createContext<Perfil | null>(null)

type Leitura = { tipo: 'lida'; perfil: Perfil | null } | { tipo: 'falha' }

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
      (perfil) => terminar({ tipo: 'lida', perfil }),
      () => terminar({ tipo: 'falha' }),
    )
    return () => {
      montado = false
    }
  }, [perfis, tentativa])

  if (leitura === null) return null

  // Uma falha não é “sem perfil”: as boas-vindas criariam outro diário por cima do que já existe.
  if (leitura.tipo === 'falha') {
    return (
      <TelaBancoIndisponivel
        falha="banco-ilegivel"
        tentando={tentando}
        aoTentarDeNovo={() => {
          setTentando(true)
          setTentativa((anterior) => anterior + 1)
        }}
      />
    )
  }

  if (leitura.perfil === null) {
    return (
      <TelaBoasVindas
        aoCriar={async (dados) => setLeitura({ tipo: 'lida', perfil: await perfis.criar(dados) })}
      />
    )
  }

  return <ContextoDoPerfil value={leitura.perfil}>{children}</ContextoDoPerfil>
}

/** O perfil do diário aberto. Só funciona dentro de `PortaDoPerfil`. */
export function usePerfil(): Perfil {
  const perfil = use(ContextoDoPerfil)
  if (!perfil) throw new Error('usePerfil precisa estar dentro de PortaDoPerfil')
  return perfil
}
