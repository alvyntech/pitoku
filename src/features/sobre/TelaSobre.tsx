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
  const { sobre } = useTextos()
  const router = useRouter()
  // O app.json vai dentro do app ao compilar, e é dele que sai também a versão que a loja mostra.
  const versao = Constants.expoConfig?.version

  return (
    <TelaEmpilhada titulo={sobre.titulo}>
      <Parte titulo={sobre.onde.titulo}>
        <AppText>{sobre.onde.texto}</AppText>
      </Parte>
      <Parte titulo={sobre.aoApagar.titulo}>
        <AppText>{sobre.aoApagar.texto}</AppText>
        {Platform.OS === 'ios' && <AppText>{sobre.aoApagar.chaveNoIPhone}</AppText>}
      </Parte>
      <Parte titulo={sobre.naoFaz.titulo}>
        <AppText>{sobre.naoFaz.texto}</AppText>
      </Parte>

      <Parte titulo={sobre.politica.titulo}>
        <AppText>{sobre.politica.texto}</AppText>
        <LinkExterno rotulo={sobre.politica.abrir} destino={sobre.politica.titulo} url={POLITICA} />
      </Parte>
      <Parte titulo={sobre.contato.titulo}>
        <AppText>{sobre.contato.texto(EMAIL)}</AppText>
        <LinkExterno
          rotulo={sobre.contato.abrir}
          destino={EMAIL}
          url={`mailto:${EMAIL}`}
          icone={Mail}
          dica={sobre.contato.dica}
          seNaoAbrir={sobre.contato.naoAbriu(EMAIL)}
        />
      </Parte>
      <Parte titulo={sobre.app.titulo}>
        {versao && <AppText>{sobre.app.versao(versao)}</AppText>}
        <Button
          variant="secondary"
          label={sobre.app.licencas}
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
