import MessageCircleMore from 'lucide-react-native/icons/message-circle-more'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { perguntaDaMeta, type Meta } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Uma meta, com o critério ou a pergunta. As ações vêm em `children`. */
export function CartaoDaMeta({ meta, children }: { meta: Meta; children: ReactNode }) {
  const textos = useTextos().plano.metas
  const pergunta = perguntaDaMeta(meta, textos.pergunta)

  return (
    <Cartao>
      <Texto variante="rotulo">{meta.texto}</Texto>
      {meta.criterio !== null && (
        <View style={estilos.grupo}>
          <Texto variante="apoio" cor="textoSecundario">
            {textos.comoAcompanhar}
          </Texto>
          <Texto>{meta.criterio}</Texto>
        </View>
      )}
      {pergunta !== null && (
        <View style={estilos.grupo}>
          <Etiqueta texto={textos.emAberto} tom="aguardando" icone={MessageCircleMore} />
          <Texto>{pergunta}</Texto>
        </View>
      )}
      <View style={estilos.acoes}>{children}</View>
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  grupo: { gap: ESPACO.pp },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
})
