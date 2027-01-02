import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import Mail from 'lucide-react-native/icons/mail'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { ExternalLink } from '@/features/help/ExternalLink'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { EMAIL, POLICY_URL } from './links'

/** Everything here ships with the app. Only the policy and the email lead out of it, with one press. */
export function AboutScreen() {
  const { about } = useTexts()
  const router = useRouter()
  // app.json goes into the app at build time, and the version that the store shows also comes from
  // it.
  const version = Constants.expoConfig?.version

  return (
    <StackScreen title={about.title}>
      <Part title={about.where.title}>
        <AppText>{about.where.text}</AppText>
      </Part>
      <Part title={about.onUninstall.title}>
        <AppText>{about.onUninstall.text}</AppText>
        {Platform.OS === 'ios' && <AppText>{about.onUninstall.iphoneKey}</AppText>}
      </Part>
      <Part title={about.doesNot.title}>
        <AppText>{about.doesNot.text}</AppText>
      </Part>

      <Part title={about.policy.title}>
        <AppText>{about.policy.text}</AppText>
        <ExternalLink label={about.policy.open} destination={about.policy.title} url={POLICY_URL} />
      </Part>
      <Part title={about.contact.title}>
        <AppText>{about.contact.text(EMAIL)}</AppText>
        <ExternalLink
          label={about.contact.open}
          destination={EMAIL}
          url={`mailto:${EMAIL}`}
          icon={Mail}
          hint={about.contact.hint}
          ifItWontOpen={about.contact.openFailed(EMAIL)}
        />
      </Part>
      <Part title={about.app.title}>
        {version && <AppText>{about.app.version(version)}</AppText>}
        <Button
          variant="secondary"
          label={about.app.licenses}
          onPress={() => router.navigate('/licenses')}
        />
      </Part>
    </StackScreen>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="label" header>
        {title}
      </AppText>
      {children}
    </Card>
  )
}
