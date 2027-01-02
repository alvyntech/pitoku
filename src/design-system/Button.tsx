import type { LucideIcon } from 'lucide-react-native'
import { Platform, Pressable, StyleSheet } from 'react-native'

import { Icone } from './Icon'
import { Texto } from './AppText'
import { ESPACO, RAIO, TOQUE_MINIMO, type Cor } from './tokens'
import { useCores } from './useColors'

type Aparencia = { fundo?: Cor; pressionado: Cor; texto: Cor; borda?: Cor }

const APARENCIAS = {
  primario: { fundo: 'acao', pressionado: 'acaoPressionada', texto: 'textoSobreAcao' },
  secundario: {
    fundo: 'cartao',
    pressionado: 'destaqueSuave',
    texto: 'destaque',
    borda: 'contorno',
  },
  texto: { pressionado: 'destaqueSuave', texto: 'destaque' },
  perigo: { fundo: 'acaoPerigo', pressionado: 'acaoPerigoPressionada', texto: 'textoSobreAcao' },
} satisfies Record<string, Aparencia>

// Em vez de esmaecer o botão todo, que deixaria o texto difícil de ler.
const DESATIVADO: Aparencia = { fundo: 'suave', pressionado: 'suave', texto: 'textoSecundario' }

type Props = {
  rotulo: string
  /** O nome para o leitor de tela, quando o `rotulo` se repete na tela. Comece pelo próprio `rotulo`. */
  nomeAcessivel?: string
  aoTocar: () => void
  tipo?: keyof typeof APARENCIAS
  icone?: LucideIcon
  desativado?: boolean
  /** Esperando algo terminar. Também não responde ao toque; diga o que acontece no `rotulo`. */
  ocupado?: boolean
  /** O que acontece ao tocar, quando o rótulo não basta para quem usa leitor de tela. */
  dica?: string
}

export function Botao({
  rotulo,
  nomeAcessivel,
  aoTocar,
  tipo = 'primario',
  icone,
  desativado = false,
  ocupado = false,
  dica,
}: Props) {
  const cores = useCores()
  const parado = desativado || ocupado
  const { fundo, pressionado, texto, borda }: Aparencia = parado ? DESATIVADO : APARENCIAS[tipo]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={nomeAcessivel}
      accessibilityHint={dica}
      accessibilityState={{
        disabled: parado,
        // No iPhone, o React Native diria “busy”, em inglês. Lá, o `rotulo` já conta o que acontece.
        busy: Platform.OS === 'ios' ? undefined : ocupado,
      }}
      disabled={parado}
      onPress={aoTocar}
      style={({ pressed }) => [
        estilos.botao,
        fundo && { backgroundColor: cores[fundo] },
        borda && { borderWidth: 1, borderColor: cores[borda] },
        pressed && { backgroundColor: cores[pressionado] },
      ]}
    >
      {icone && <Icone desenho={icone} cor={texto} />}
      <Texto variante="rotulo" cor={texto} estilo={estilos.rotulo}>
        {rotulo}
      </Texto>
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  botao: {
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    // Em uma linha que quebra, com letra grande, o botão passaria da borda da tela.
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACO.p,
    paddingVertical: ESPACO.m,
    paddingHorizontal: ESPACO.g,
    borderRadius: RAIO.botao,
  },
  rotulo: { flexShrink: 1, textAlign: 'center' },
})
