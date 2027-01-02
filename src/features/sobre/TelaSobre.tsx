import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import Mail from 'lucide-react-native/icons/mail'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'

import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { Texto } from '@/design-system/AppText'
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
        <Texto>{sobre.onde.texto}</Texto>
      </Parte>
      <Parte titulo={sobre.aoApagar.titulo}>
        <Texto>{sobre.aoApagar.texto}</Texto>
        {Platform.OS === 'ios' && <Texto>{sobre.aoApagar.chaveNoIPhone}</Texto>}
      </Parte>
      <Parte titulo={sobre.naoFaz.titulo}>
        <Texto>{sobre.naoFaz.texto}</Texto>
      </Parte>

      <Parte titulo={sobre.politica.titulo}>
        <Texto>{sobre.politica.texto}</Texto>
        <LinkExterno rotulo={sobre.politica.abrir} destino={sobre.politica.titulo} url={POLITICA} />
      </Parte>
      <Parte titulo={sobre.contato.titulo}>
        <Texto>{sobre.contato.texto(EMAIL)}</Texto>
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
        {versao && <Texto>{sobre.app.versao(versao)}</Texto>}
        <Botao
          tipo="secundario"
          rotulo={sobre.app.licencas}
          aoTocar={() => router.navigate('/licencas')}
        />
      </Parte>
    </TelaEmpilhada>
  )
}

function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Cartao>
      <Texto variante="rotulo" cabecalho>
        {titulo}
      </Texto>
      {children}
    </Cartao>
  )
}
