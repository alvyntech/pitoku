import CircleAlert from 'lucide-react-native/icons/circle-alert'
import { StyleSheet, View } from 'react-native'

import { Icone } from './Icon'
import { Texto } from './AppText'
import { ESPACO } from './tokens'
import { useAnuncioNoIOS } from './useIosAnnouncement'

/** Um erro por escrito, com ícone. Os dois leitores de tela o leem quando surge ou muda. */
export function MensagemDeErro({ texto }: { texto: string }) {
  useAnuncioNoIOS(texto)

  return (
    <View accessibilityLiveRegion="polite" style={estilos.erro}>
      <Icone desenho={CircleAlert} cor="perigo" tamanho={18} />
      <Texto variante="apoio" cor="perigo" estilo={estilos.texto}>
        {texto}
      </Texto>
    </View>
  )
}

const estilos = StyleSheet.create({
  erro: { flexDirection: 'row', gap: ESPACO.p },
  texto: { flex: 1 },
})
