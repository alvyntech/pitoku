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

/** Shows the app only when there is a profile. Without one, shows the onboarding. */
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

  /** The file opened, but part of it cannot be read. It may have been temporary. */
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

  // A failure is not “no profile”: the onboarding would create another diary over the existing one.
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
          {/* After the diary is replaced, the open screens are recreated: none of them keeps the old data. */}
          <Fragment key={load.attempt}>{children}</Fragment>
        </ProfileContext>
      </EditProfileContext>
    </ReloadContext>
  )
}

/** The profile of the open diary. Only works inside `ProfileGate`. */
export function useProfile(): Profile {
  const profile = use(ProfileContext)
  if (!profile) throw new Error('useProfile must be used inside ProfileGate')
  return profile
}

/**
 * Saves a change to the profile. The open screens show the new value at once, without being
 * recreated. Rejects if it could not be saved.
 */
export function useEditProfile(): EditProfileFn {
  const edit = use(EditProfileContext)
  if (!edit) throw new Error('useEditProfile must be used inside ProfileGate')
  return edit
}

/** Reads everything again. Call it after replacing the whole diary with another one. */
export function useReloadDiary(): () => void {
  const reload = use(ReloadContext)
  if (!reload) throw new Error('useReloadDiary must be used inside ProfileGate')
  return reload
}
