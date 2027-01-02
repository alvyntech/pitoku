import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { Citation } from '@/domain/region'
import { useLocalidade, useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { LinkExterno } from './LinkExterno'

/** Tudo o que está aqui vem no app. A internet só entra quando a família toca em um link. */
export function TelaAjuda() {
  const { localidade, textos } = useLocalidade()
  const { help: ajuda } = textos
  const { terms: termos, services: canais, sources: fontes } = localidade.help

  return (
    <TelaEmpilhada titulo={ajuda.title}>
      <Card>
        <AppText variant="label">{ajuda.notice.title}</AppText>
        <AppText>{ajuda.notice.text}</AppText>
      </Card>

      <Secao titulo={ajuda.terms.title} descricao={ajuda.terms.description}>
        {termos.map(({ acronym: sigla, name: nome, explanation: explicacao, ...origem }) => (
          <Card key={nome}>
            <AppText variant="label" header>
              {sigla ? `${sigla} · ${nome}` : nome}
            </AppText>
            <AppText>{explicacao}</AppText>
            <DeOndeVeio {...origem} />
          </Card>
        ))}
      </Secao>

      <Secao titulo={ajuda.services.title} descricao={ajuda.services.description}>
        {canais.map(
          ({ name: nome, explanation: explicacao, contacts: contatos, site, ...origem }) => (
            <Card key={nome}>
              <AppText variant="label" header>
                {nome}
              </AppText>
              <AppText>{explicacao}</AppText>
              {contatos?.map((contato) => (
                <AppText key={contato}>{contato}</AppText>
              ))}
              <DeOndeVeio {...origem} />
              {site && <LinkExterno rotulo={ajuda.services.open} destino={nome} url={site} />}
            </Card>
          ),
        )}
      </Secao>

      <Secao titulo={ajuda.sources.title} descricao={ajuda.sources.description}>
        {fontes.map(({ name: nome, url, readOn: consultadaEm }) => (
          <Card key={url}>
            <AppText variant="label" header>
              {nome}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {`${url.split('/')[2]}\n${ajuda.checkedOn(consultadaEm)}`}
            </AppText>
            <LinkExterno rotulo={ajuda.sources.open} destino={nome} url={url} />
          </Card>
        ))}
      </Secao>
    </TelaEmpilhada>
  )
}

function Secao(props: { titulo: string; descricao: string; children: ReactNode }) {
  return (
    <View style={estilos.secao}>
      <AppText variant="section" header>
        {props.titulo}
      </AppText>
      <AppText color="textSecondary">{props.descricao}</AppText>
      {props.children}
    </View>
  )
}

function DeOndeVeio({ source: fonte, excerpt: trecho }: Citation) {
  const { help: ajuda } = useTextos()

  return (
    <AppText variant="caption" color="textSecondary">
      {`${ajuda.source(fonte.name, trecho)} ${ajuda.checkedOn(fonte.readOn)}`}
    </AppText>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: SPACE.m, marginTop: SPACE.s },
})
