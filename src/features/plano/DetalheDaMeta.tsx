import MessageCircleMore from 'lucide-react-native/icons/message-circle-more'
import { StyleSheet, View } from 'react-native'

import { Etiqueta } from '@/design-system/Etiqueta'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { perguntaDaMeta, type Meta } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** O critério da meta, ou a pergunta de quando ele falta. */
export function DetalheDaMeta({ meta }: { meta: Meta }) {
  const textos = useTextos().plano.metas
  const pergunta = perguntaDaMeta(meta, textos.pergunta)

  return (
    <>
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
    </>
  )
}

const estilos = StyleSheet.create({
  grupo: { gap: ESPACO.pp },
})
