import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Cartao } from '@/design-system/Cartao'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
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
      <Cartao>
        <Texto variante="rotulo">{ajuda.aviso.titulo}</Texto>
        <Texto>{ajuda.aviso.texto}</Texto>
      </Cartao>

      <Secao titulo={ajuda.termos.titulo} descricao={ajuda.termos.descricao}>
        {termos.map(({ acronym: sigla, name: nome, explanation: explicacao, ...origem }) => (
          <Cartao key={nome}>
            <Texto variante="rotulo" cabecalho>
              {sigla ? `${sigla} · ${nome}` : nome}
            </Texto>
            <Texto>{explicacao}</Texto>
            <DeOndeVeio {...origem} />
          </Cartao>
        ))}
      </Secao>

      <Secao titulo={ajuda.canais.titulo} descricao={ajuda.canais.descricao}>
        {canais.map(
          ({ name: nome, explanation: explicacao, contacts: contatos, site, ...origem }) => (
            <Cartao key={nome}>
              <Texto variante="rotulo" cabecalho>
                {nome}
              </Texto>
              <Texto>{explicacao}</Texto>
              {contatos?.map((contato) => (
                <Texto key={contato}>{contato}</Texto>
              ))}
              <DeOndeVeio {...origem} />
              {site && <LinkExterno rotulo={ajuda.canais.abrir} destino={nome} url={site} />}
            </Cartao>
          ),
        )}
      </Secao>

      <Secao titulo={ajuda.fontes.titulo} descricao={ajuda.fontes.descricao}>
        {fontes.map(({ name: nome, url, readOn: consultadaEm }) => (
          <Cartao key={url}>
            <Texto variante="rotulo" cabecalho>
              {nome}
            </Texto>
            <Texto variante="apoio" cor="textoSecundario">
              {`${url.split('/')[2]}\n${ajuda.conferidaEm(consultadaEm)}`}
            </Texto>
            <LinkExterno rotulo={ajuda.fontes.abrir} destino={nome} url={url} />
          </Cartao>
        ))}
      </Secao>
    </TelaEmpilhada>
  )
}

function Secao(props: { titulo: string; descricao: string; children: ReactNode }) {
  return (
    <View style={estilos.secao}>
      <Texto variante="secao" cabecalho>
        {props.titulo}
      </Texto>
      <Texto cor="textoSecundario">{props.descricao}</Texto>
      {props.children}
    </View>
  )
}

function DeOndeVeio({ source: fonte, excerpt: trecho }: Citation) {
  const { ajuda } = useTextos()

  return (
    <Texto variante="apoio" cor="textoSecundario">
      {`${ajuda.fonte(fonte.name, trecho)} ${ajuda.conferidaEm(fonte.readOn)}`}
    </Texto>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: ESPACO.m, marginTop: ESPACO.p },
})
