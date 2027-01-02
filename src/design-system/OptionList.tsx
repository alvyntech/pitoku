import Circle from 'lucide-react-native/icons/circle'
import CircleCheck from 'lucide-react-native/icons/circle-check'
import Square from 'lucide-react-native/icons/square'
import SquareCheck from 'lucide-react-native/icons/square-check'
import { Platform, Pressable, StyleSheet, View, type AccessibilityProps } from 'react-native'

import { Icone } from './Icon'
import { Texto } from './AppText'
import { ESPACO, RAIO, TOQUE_MINIMO } from './tokens'
import { useCores } from './useColors'

type Opcao<Valor> = { valor: Valor; rotulo: string; ajuda?: string }

type Props<Valor> = { rotulo: string; opcoes: readonly Opcao<Valor>[] } & (
  | { varias?: false; escolhida: Valor | null; aoEscolher: (valor: Valor) => void }
  | { varias: true; escolhidas: readonly Valor[]; aoEscolher: (valores: Valor[]) => void }
)

/**
 * No iPhone, o React Native fala “radio button”, “checkbox” e “checked” em inglês, porque as traduções dele
 * vêm vazias. Estes papéis e estados são do próprio VoiceOver, que os diz no idioma do aparelho.
 */
const paraOLeitor = (varias: boolean, marcada: boolean): AccessibilityProps =>
  Platform.OS === 'ios'
    ? varias
      ? { accessibilityRole: 'switch', accessibilityState: { checked: marcada } }
      : { accessibilityRole: 'button', accessibilityState: { selected: marcada } }
    : {
        accessibilityRole: varias ? 'checkbox' : 'radio',
        accessibilityState: { checked: marcada },
      }

/** Uma escolha só, ou várias com `varias`. A linha inteira é o alvo. */
export function ListaDeOpcoes<Valor extends string>(props: Props<Valor>) {
  const cores = useCores()
  const { rotulo, opcoes, varias } = props

  const estaEscolhida = (valor: Valor) =>
    props.varias ? props.escolhidas.includes(valor) : props.escolhida === valor

  const escolher = (valor: Valor) => {
    if (!props.varias) props.aoEscolher(valor)
    else if (estaEscolhida(valor)) props.aoEscolher(props.escolhidas.filter((v) => v !== valor))
    else props.aoEscolher([...props.escolhidas, valor])
  }

  return (
    <View
      accessibilityRole={varias ? undefined : 'radiogroup'}
      accessibilityLabel={varias ? undefined : rotulo}
      style={estilos.lista}
    >
      <Texto variante="rotulo">{rotulo}</Texto>
      {opcoes.map((opcao) => {
        const marcada = estaEscolhida(opcao.valor)
        const desenho = varias ? (marcada ? SquareCheck : Square) : marcada ? CircleCheck : Circle

        return (
          <Pressable
            key={opcao.valor}
            {...paraOLeitor(varias === true, marcada)}
            onPress={() => escolher(opcao.valor)}
            style={({ pressed }) => [
              estilos.opcao,
              {
                backgroundColor: marcada || pressed ? cores.destaqueSuave : cores.cartao,
                borderColor: marcada ? cores.destaque : cores.contorno,
              },
            ]}
          >
            <Icone desenho={desenho} cor={marcada ? 'destaque' : 'contorno'} tamanho={22} />
            <View style={estilos.textos}>
              <Texto variante={marcada ? 'rotulo' : 'corpo'} cor={marcada ? 'destaque' : 'texto'}>
                {opcao.rotulo}
              </Texto>
              {opcao.ajuda && (
                <Texto variante="apoio" cor="textoSecundario">
                  {opcao.ajuda}
                </Texto>
              )}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const estilos = StyleSheet.create({
  lista: { gap: ESPACO.p },
  opcao: {
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO.m,
    paddingVertical: ESPACO.p,
    paddingHorizontal: ESPACO.m,
    borderWidth: 1,
    borderRadius: RAIO.campo,
  },
  textos: { flex: 1 },
})
