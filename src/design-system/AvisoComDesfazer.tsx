import CircleCheck from 'lucide-react-native/icons/circle-check'
import X from 'lucide-react-native/icons/x'
import { useEffect } from 'react'
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native'

import { BotaoDeIcone } from './BotaoDeIcone'
import { Icone } from './Icone'
import { Texto } from './Texto'
import { ESPACO, RAIO, TOQUE_MINIMO } from './tokens'
import { useCores } from './useCores'

type Props = {
  mensagem: string
  textoDesfazer: string
  aoDesfazer: () => void
  textoFechar: string
  aoFechar: () => void
}

/**
 * Confirma o que foi feito e deixa voltar atrás. Não some sozinho: quem precisa de mais tempo para ler
 * não perde o Desfazer. Coloque depois da área que rola, para não cobrir o conteúdo com letra grande.
 */
export function AvisoComDesfazer({
  mensagem,
  textoDesfazer,
  aoDesfazer,
  textoFechar,
  aoFechar,
}: Props) {
  const cores = useCores()

  // No Android, quem anuncia é o accessibilityLiveRegion, que não existe no iOS.
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(mensagem)
  }, [mensagem])

  return (
    <View style={[estilos.aviso, { backgroundColor: cores.aviso }]}>
      <View accessibilityLiveRegion="polite" style={estilos.mensagem}>
        <Icone desenho={CircleCheck} cor="iconeSobreAviso" tamanho={22} />
        <Texto variante="corpo" cor="textoSobreAviso" estilo={estilos.texto}>
          {mensagem}
        </Texto>
      </View>
      <View style={estilos.acoes}>
        <Pressable
          accessibilityRole="button"
          onPress={aoDesfazer}
          style={({ pressed }) => [
            estilos.desfazer,
            pressed && { backgroundColor: cores.avisoPressionado },
          ]}
        >
          <Texto variante="rotulo" cor="destaqueSobreAviso">
            {textoDesfazer}
          </Texto>
        </Pressable>
        <BotaoDeIcone
          rotulo={textoFechar}
          icone={X}
          aoTocar={aoFechar}
          cor="destaqueSobreAviso"
          corAoTocar="avisoPressionado"
        />
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  aviso: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: ESPACO.p,
    paddingVertical: ESPACO.pp,
    paddingLeft: ESPACO.g,
    paddingRight: ESPACO.pp,
    borderRadius: RAIO.botao,
  },
  mensagem: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 160,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO.m,
    paddingVertical: ESPACO.p,
  },
  texto: { flex: 1 },
  acoes: { flexShrink: 1, flexDirection: 'row', alignItems: 'center' },
  desfazer: {
    flexShrink: 1,
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: ESPACO.m,
    borderRadius: RAIO.botao,
  },
})
