import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { Icone } from './Icon'
import { Texto } from './AppText'
import { ESPACO, RAIO, type Cor } from './tokens'
import { useCores } from './useColors'

const TONS = {
  neutro: { fundo: 'destaqueSuave', texto: 'destaque' },
  positivo: { fundo: 'positivoSuave', texto: 'positivo' },
  aguardando: { fundo: 'aguardandoSuave', texto: 'aguardando' },
} satisfies Record<string, { fundo: Cor; texto: Cor }>

type Props = {
  /** Diz a situação por escrito: a cor nunca é o único sinal. */
  texto: string
  tom?: keyof typeof TONS
  icone?: LucideIcon
}

export function Etiqueta({ texto, tom = 'neutro', icone }: Props) {
  const cores = useCores()
  const { fundo, texto: cor } = TONS[tom]

  return (
    <View style={[estilos.etiqueta, { backgroundColor: cores[fundo] }]}>
      {icone && <Icone desenho={icone} cor={cor} tamanho={14} />}
      <Texto variante="etiqueta" cor={cor} estilo={estilos.texto}>
        {texto}
      </Texto>
    </View>
  )
}

const estilos = StyleSheet.create({
  etiqueta: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO.pp,
    paddingVertical: ESPACO.pp,
    paddingHorizontal: ESPACO.m,
    borderRadius: RAIO.etiqueta,
  },
  texto: { flexShrink: 1 },
})
