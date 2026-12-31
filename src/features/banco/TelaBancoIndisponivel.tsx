import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { FalhaAoAbrir } from '@/data/banco/abertura'
import { Botao } from '@/design-system/Botao'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

interface Props {
  falha: FalhaAoAbrir
  /** O diário de antes já foi apagado, a pedido da família. O que não abriu foi o novo. */
  depoisDeApagar?: boolean
  tentando: boolean
  aoTentarDeNovo: () => void
}

export function TelaBancoIndisponivel({
  falha,
  depoisDeApagar = false,
  tentando,
  aoTentarDeNovo,
}: Props) {
  const cores = useCores()
  const { banco } = useTextos()
  const { titulo, paragrafos } = (depoisDeApagar ? banco.falhasDepoisDeApagar : banco.falhas)[falha]

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Texto variante="titulo" cabecalho>
          {titulo}
        </Texto>
        {paragrafos.map((paragrafo) => (
          <Texto key={paragrafo} cor="textoSecundario">
            {paragrafo}
          </Texto>
        ))}
        <Botao
          rotulo={tentando ? banco.tentando : banco.tentarDeNovo}
          ocupado={tentando}
          aoTocar={aoTentarDeNovo}
        />
      </ScrollView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: ESPACO.gg, gap: ESPACO.m },
})
