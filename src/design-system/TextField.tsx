import { useId, useState, type ComponentRef, type Ref } from 'react'
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native'

import { MensagemDeErro } from './ErrorMessage'
import { Texto } from './AppText'
import { ESPACO, RAIO, TEXTO, TOQUE_MINIMO } from './tokens'
import { useCores } from './useColors'

type Props = {
  /** Para levar o foco ao campo, com `focus()`. */
  ref?: Ref<ComponentRef<typeof TextInput>>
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
  ref,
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
  const idDoRotulo = useId()
  const [comFoco, setComFoco] = useState(false)
  const borda = erro ? cores.perigo : comFoco ? cores.destaque : cores.contorno

  return (
    <View style={estilos.grupo}>
      <Texto variante="rotulo" id={idDoRotulo}>
        {rotulo}
      </Texto>
      <TextInput
        {...teclado}
        ref={ref}
        // No Android, um accessibilityLabel no campo pode ser lido no lugar do que a pessoa escreveu.
        {...(Platform.OS === 'android'
          ? { accessibilityLabelledBy: idDoRotulo }
          : { accessibilityLabel: rotulo })}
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
      {erro && <MensagemDeErro texto={erro} />}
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
})
