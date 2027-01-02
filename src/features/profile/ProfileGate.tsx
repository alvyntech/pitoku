import { createContext, Fragment, use, useEffect, useState, type ReactNode } from 'react'
import { Alert } from 'react-native'

import type { ProfileData, Profile } from '@/domain/profile'
import { useRecomecar } from '@/features/database/DatabaseGate'
import { TelaBancoIndisponivel } from '@/features/database/DatabaseUnavailableScreen'
import { useRepositorios } from '@/features/database/useRepositories'
import { BoasVindasComCopia } from '@/features/backup/OnboardingWithBackup'
import { useTextos } from '@/features/region/RegionProvider'

const ContextoDoPerfil = createContext<Profile | null>(null)
const ContextoDeRecarregar = createContext<(() => void) | null>(null)

type EditarPerfil = (mudanca: Partial<ProfileData>) => Promise<void>
const ContextoDeEditar = createContext<EditarPerfil | null>(null)

type Leitura = { tipo: 'lida'; perfil: Profile | null; tentativa: number } | { tipo: 'failure' }

/** Só mostra o app quando há um perfil. Sem nenhum, mostra as boas-vindas. */
export function PortaDoPerfil({ children }: { children: ReactNode }) {
  const { profiles: perfis } = useRepositorios()
  const recomecar = useRecomecar()
  const { database: textos } = useTextos()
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
    perfis.current().then(
      (perfil) => terminar({ tipo: 'lida', perfil, tentativa }),
      () => terminar({ tipo: 'failure' }),
    )
    return () => {
      montado = false
    }
  }, [perfis, tentativa])

  const recarregar = () => setTentativa((anterior) => anterior + 1)

  /** O arquivo abriu, mas uma parte dele não pode ser lida. Pode ter sido passageiro. */
  async function aindaNaoAbre(): Promise<boolean> {
    try {
      await perfis.current()
    } catch {
      return true
    }
    recarregar()
    Alert.alert(textos.opensAgain.title, textos.opensAgain.message)
    return false
  }

  if (leitura === null) return null

  // Uma falha não é “sem perfil”: as boas-vindas criariam outro diário por cima do que já existe.
  if (leitura.tipo === 'failure') {
    return (
      <TelaBancoIndisponivel
        falha="unreadable-database"
        tentando={tentando}
        aoTentarDeNovo={() => {
          setTentando(true)
          recarregar()
        }}
        aoRecomecar={(copia) => recomecar(copia, aindaNaoAbre)}
      />
    )
  }

  if (leitura.perfil === null) {
    return (
      <BoasVindasComCopia
        aoCriar={async (dados) =>
          setLeitura({ tipo: 'lida', perfil: await perfis.create(dados), tentativa })
        }
        aoRestaurar={recarregar}
      />
    )
  }

  const { perfil } = leitura
  const editar: EditarPerfil = async (mudanca) => {
    const editado = await perfis.edit(perfil.id, { ...perfil, ...mudanca })
    setLeitura({ ...leitura, perfil: editado })
  }

  return (
    <ContextoDeRecarregar value={recarregar}>
      <ContextoDeEditar value={editar}>
        <ContextoDoPerfil value={perfil}>
          {/* Depois de trocar o diário, as telas abertas são refeitas: nenhuma fica com os dados antigos. */}
          <Fragment key={leitura.tentativa}>{children}</Fragment>
        </ContextoDoPerfil>
      </ContextoDeEditar>
    </ContextoDeRecarregar>
  )
}

/** O perfil do diário aberto. Só funciona dentro de `PortaDoPerfil`. */
export function usePerfil(): Profile {
  const perfil = use(ContextoDoPerfil)
  if (!perfil) throw new Error('usePerfil precisa estar dentro de PortaDoPerfil')
  return perfil
}

/**
 * Guarda uma mudança no perfil. As telas abertas mostram o valor novo na hora, sem serem refeitas.
 * Rejeita se não der para guardar.
 */
export function useEditarPerfil(): EditarPerfil {
  const editar = use(ContextoDeEditar)
  if (!editar) throw new Error('useEditarPerfil precisa estar dentro de PortaDoPerfil')
  return editar
}

/** Lê tudo de novo. Chame depois de trocar o diário inteiro por outro. */
export function useRecarregarDiario(): () => void {
  const recarregar = use(ContextoDeRecarregar)
  if (!recarregar) throw new Error('useRecarregarDiario precisa estar dentro de PortaDoPerfil')
  return recarregar
}
