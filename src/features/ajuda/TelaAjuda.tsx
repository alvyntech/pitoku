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
  const { ajuda } = textos
  const { terms: termos, services: canais, sources: fontes } = localidade.help

  return (
    <TelaEmpilhada titulo={ajuda.titulo}>
      <Card>
        <AppText variant="label">{ajuda.aviso.titulo}</AppText>
        <AppText>{ajuda.aviso.texto}</AppText>
      </Card>

      <Secao titulo={ajuda.termos.titulo} descricao={ajuda.termos.descricao}>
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

      <Secao titulo={ajuda.canais.titulo} descricao={ajuda.canais.descricao}>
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
              {site && <LinkExterno rotulo={ajuda.canais.abrir} destino={nome} url={site} />}
            </Card>
          ),
        )}
      </Secao>

      <Secao titulo={ajuda.fontes.titulo} descricao={ajuda.fontes.descricao}>
        {fontes.map(({ name: nome, url, readOn: consultadaEm }) => (
          <Card key={url}>
            <AppText variant="label" header>
              {nome}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {`${url.split('/')[2]}\n${ajuda.conferidaEm(consultadaEm)}`}
            </AppText>
            <LinkExterno rotulo={ajuda.fontes.abrir} destino={nome} url={url} />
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
  const { ajuda } = useTextos()

  return (
    <AppText variant="caption" color="textSecondary">
      {`${ajuda.fonte(fonte.name, trecho)} ${ajuda.conferidaEm(fonte.readOn)}`}
    </AppText>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: SPACE.m, marginTop: SPACE.s },
})
