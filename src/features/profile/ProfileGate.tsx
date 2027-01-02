import { createContext, Fragment, use, useEffect, useState, type ReactNode } from 'react'
import { Alert } from 'react-native'

import type { ProfileData, Profile } from '@/domain/profile'
import { useStartOver } from '@/features/database/DatabaseGate'
import { DatabaseUnavailableScreen } from '@/features/database/DatabaseUnavailableScreen'
import { useRepositories } from '@/features/database/useRepositories'
import { OnboardingWithBackup } from '@/features/backup/OnboardingWithBackup'
import { useTexts } from '@/features/region/RegionProvider'

const ProfileContext = createContext<Profile | null>(null)
const ReloadContext = createContext<(() => void) | null>(null)

type EditProfileFn = (change: Partial<ProfileData>) => Promise<void>
const EditProfileContext = createContext<EditProfileFn | null>(null)

type Load = { type: 'loaded'; profile: Profile | null; attempt: number } | { type: 'failure' }

/** Só mostra o app quando há um perfil. Sem nenhum, mostra as boas-vindas. */
export function ProfileGate({ children }: { children: ReactNode }) {
  const { profiles } = useRepositories()
  const startOver = useStartOver()
  const { database: texts } = useTexts()
  const [load, setLoadId] = useState<Load | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    let mounted = true
    const finish = (result: Load) => {
      if (!mounted) return
      setLoadId(result)
      setRetrying(false)
    }
    profiles.current().then(
      (profile) => finish({ type: 'loaded', profile, attempt }),
      () => finish({ type: 'failure' }),
    )
    return () => {
      mounted = false
    }
  }, [profiles, attempt])

  const reload = () => setAttempt((previous) => previous + 1)

  /** O arquivo abriu, mas uma parte dele não pode ser lida. Pode ter sido passageiro. */
  async function stillWontOpen(): Promise<boolean> {
    try {
      await profiles.current()
    } catch {
      return true
    }
    reload()
    Alert.alert(texts.opensAgain.title, texts.opensAgain.message)
    return false
  }

  if (load === null) return null

  // Uma falha não é “sem perfil”: as boas-vindas criariam outro diário por cima do que já existe.
  if (load.type === 'failure') {
    return (
      <DatabaseUnavailableScreen
        failure="unreadable-database"
        retrying={retrying}
        onRetry={() => {
          setRetrying(true)
          reload()
        }}
        onStartOver={(backup) => startOver(backup, stillWontOpen)}
      />
    )
  }

  if (load.profile === null) {
    return (
      <OnboardingWithBackup
        onCreate={async (data) =>
          setLoadId({ type: 'loaded', profile: await profiles.create(data), attempt })
        }
        onRestored={reload}
      />
    )
  }

  const { profile } = load
  const edit: EditProfileFn = async (change) => {
    const edited = await profiles.edit(profile.id, { ...profile, ...change })
    setLoadId({ ...load, profile: edited })
  }

  return (
    <ReloadContext value={reload}>
      <EditProfileContext value={edit}>
        <ProfileContext value={profile}>
          {/* Depois de trocar o diário, as telas abertas são refeitas: nenhuma fica com os dados antigos. */}
          <Fragment key={load.attempt}>{children}</Fragment>
        </ProfileContext>
      </EditProfileContext>
    </ReloadContext>
  )
}

/** O perfil do diário aberto. Só funciona dentro de `ProfileGate`. */
export function useProfile(): Profile {
  const profile = use(ProfileContext)
  if (!profile) throw new Error('usePerfil precisa estar dentro de PortaDoPerfil')
  return profile
}

/**
 * Guarda uma mudança no perfil. As telas abertas mostram o valor novo na hora, sem serem refeitas.
 * Rejeita se não der para guardar.
 */
export function useEditProfile(): EditProfileFn {
  const edit = use(EditProfileContext)
  if (!edit) throw new Error('useEditarPerfil precisa estar dentro de PortaDoPerfil')
  return edit
}

/** Lê tudo de novo. Chame depois de trocar o diário inteiro por outro. */
export function useReloadDiary(): () => void {
  const reload = use(ReloadContext)
  if (!reload) throw new Error('useRecarregarDiario precisa estar dentro de PortaDoPerfil')
  return reload
}
