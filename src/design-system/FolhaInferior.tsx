import X from 'lucide-react-native/icons/x'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BotaoDeIcone } from './BotaoDeIcone'
import { Texto } from './Texto'
import { ESPACO, RAIO } from './tokens'
import { useCores } from './useCores'
import { useReduzirMovimento } from './useReduzirMovimento'

type Props = {
  visivel: boolean
  titulo: string
  textoFechar: string
  /** Também é chamado pelo toque fora da folha e pelo botão Voltar do Android. */
  aoFechar: () => void
  children: ReactNode
}

export function FolhaInferior({ visivel, titulo, textoFechar, aoFechar, children }: Props) {
  const cores = useCores()
  const margens = useSafeAreaInsets()
  const reduzirMovimento = useReduzirMovimento()

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={visivel}
      animationType={reduzirMovimento ? 'none' : 'fade'}
      supportedOrientations={['portrait', 'portrait-upside-down', 'landscape']}
      onRequestClose={aoFechar}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[estilos.tela, { paddingTop: margens.top + ESPACO.xg }]}
      >
        {/* Fora do leitor de tela, que já tem o botão de fechar. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={aoFechar}
          style={[StyleSheet.absoluteFill, { backgroundColor: cores.veu }]}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={aoFechar}
          style={[estilos.folha, { backgroundColor: cores.cartao }]}
        >
          {/* O título rola junto: com letra grande, preso no topo ele tomaria a folha toda. */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              estilos.conteudo,
              {
                paddingBottom: margens.bottom + ESPACO.gg,
                paddingLeft: margens.left + ESPACO.gg,
                paddingRight: margens.right + ESPACO.gg,
              },
            ]}
          >
            <View style={estilos.topo}>
              <Texto variante="secao" cabecalho estilo={estilos.titulo}>
                {titulo}
              </Texto>
              <BotaoDeIcone rotulo={textoFechar} icone={X} aoTocar={aoFechar} />
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  folha: {
    flexShrink: 1,
    width: '100%',
    maxWidth: 560,
    borderTopLeftRadius: RAIO.folha,
    borderTopRightRadius: RAIO.folha,
    overflow: 'hidden',
  },
  conteudo: { paddingTop: ESPACO.m, gap: ESPACO.g },
  topo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO.p },
  titulo: { flex: 1, paddingTop: ESPACO.m },
})
