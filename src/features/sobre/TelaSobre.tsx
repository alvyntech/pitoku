import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import Mail from 'lucide-react-native/icons/mail'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { LinkExterno } from '@/features/ajuda/LinkExterno'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { EMAIL, POLITICA } from './enderecos'

/** Tudo o que está aqui vem no app. Só a política e o e-mail saem dele, com um toque. */
export function TelaSobre() {
  const { about: sobre } = useTextos()
  const router = useRouter()
  // O app.json vai dentro do app ao compilar, e é dele que sai também a versão que a loja mostra.
  const versao = Constants.expoConfig?.version

  return (
    <TelaEmpilhada titulo={sobre.title}>
      <Parte titulo={sobre.where.title}>
        <AppText>{sobre.where.text}</AppText>
      </Parte>
      <Parte titulo={sobre.onUninstall.title}>
        <AppText>{sobre.onUninstall.text}</AppText>
        {Platform.OS === 'ios' && <AppText>{sobre.onUninstall.iphoneKey}</AppText>}
      </Parte>
      <Parte titulo={sobre.doesNot.title}>
        <AppText>{sobre.doesNot.text}</AppText>
      </Parte>

      <Parte titulo={sobre.policy.title}>
        <AppText>{sobre.policy.text}</AppText>
        <LinkExterno rotulo={sobre.policy.open} destino={sobre.policy.title} url={POLITICA} />
      </Parte>
      <Parte titulo={sobre.contact.title}>
        <AppText>{sobre.contact.text(EMAIL)}</AppText>
        <LinkExterno
          rotulo={sobre.contact.open}
          destino={EMAIL}
          url={`mailto:${EMAIL}`}
          icone={Mail}
          dica={sobre.contact.hint}
          seNaoAbrir={sobre.contact.openFailed(EMAIL)}
        />
      </Parte>
      <Parte titulo={sobre.app.title}>
        {versao && <AppText>{sobre.app.version(versao)}</AppText>}
        <Button
          variant="secondary"
          label={sobre.app.licenses}
          onPress={() => router.navigate('/licencas')}
        />
      </Parte>
    </TelaEmpilhada>
  )
}

function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="label" header>
        {titulo}
      </AppText>
      {children}
    </Card>
  )
}
