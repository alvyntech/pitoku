import CircleAlert from 'lucide-react-native/icons/circle-alert'
import { useState } from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'

import { Icone } from './Icone'
import { Texto } from './Texto'
import { ESPACO, RAIO, TEXTO, TOQUE_MINIMO } from './tokens'
import { useAnuncioNoIOS } from './useAnuncioNoIOS'
import { useCores } from './useCores'

type Props = {
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
  exemplo?: string
  ajuda?: string
  erro?: string
  variasLinhas?: boolean
  /** O resto do teclado: tipo, preenchimento automático, tecla de envio. */
  teclado?: Pick<
    TextInputProps,
    | 'autoCapitalize'
    | 'autoComplete'
    | 'autoCorrect'
    | 'inputMode'
    | 'maxLength'
    | 'onSubmitEditing'
    | 'returnKeyType'
    | 'secureTextEntry'
  >
}

export function Campo({
  rotulo,
  valor,
  aoMudar,
  exemplo,
  ajuda,
  erro,
  variasLinhas = false,
  teclado,
}: Props) {
  const cores = useCores()
  const [comFoco, setComFoco] = useState(false)
  useAnuncioNoIOS(erro)
  const borda = erro ? cores.perigo : comFoco ? cores.destaque : cores.contorno

  return (
    <View style={estilos.grupo}>
      <Texto variante="rotulo">{rotulo}</Texto>
      <TextInput
        {...teclado}
        accessibilityLabel={rotulo}
        accessibilityHint={[erro, ajuda].filter(Boolean).join(' ') || undefined}
        value={valor}
        onChangeText={aoMudar}
        onFocus={() => setComFoco(true)}
        onBlur={() => setComFoco(false)}
        placeholder={exemplo}
        placeholderTextColor={cores.textoSecundario}
        cursorColor={cores.destaque}
        multiline={variasLinhas}
        style={[
          estilos.campo,
          variasLinhas && estilos.variasLinhas,
          { color: cores.texto, backgroundColor: cores.cartao, borderColor: borda },
        ]}
      />
      {erro && (
        <View accessibilityLiveRegion="polite" style={estilos.erro}>
          <Icone desenho={CircleAlert} cor="perigo" tamanho={18} />
          <Texto variante="apoio" cor="perigo" estilo={estilos.textoDoErro}>
            {erro}
          </Texto>
        </View>
      )}
      {ajuda && (
        <Texto variante="apoio" cor="textoSecundario">
          {ajuda}
        </Texto>
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  grupo: { gap: ESPACO.p },
  campo: {
    fontFamily: TEXTO.corpo.fontFamily,
    fontWeight: TEXTO.corpo.fontWeight,
    fontSize: TEXTO.corpo.fontSize,
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    paddingVertical: ESPACO.m,
    paddingHorizontal: ESPACO.m,
    borderWidth: 1.5,
    borderRadius: RAIO.campo,
  },
  variasLinhas: { minHeight: 96, textAlignVertical: 'top' },
  erro: { flexDirection: 'row', gap: ESPACO.p },
  textoDoErro: { flex: 1 },
})
