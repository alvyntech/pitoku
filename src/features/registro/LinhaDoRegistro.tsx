import ChevronRight from 'lucide-react-native/icons/chevron-right'
import Clock3 from 'lucide-react-native/icons/clock-3'
import { Pressable, StyleSheet, View } from 'react-native'

import { Etiqueta } from '@/design-system/Etiqueta'
import { Icone } from '@/design-system/Icone'
import { Texto } from '@/design-system/Texto'
import { ESPACO, RAIO, TOQUE_MINIMO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import type { IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { excerpt } from '@/domain/text'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { DesenhoDoTipo } from './DesenhoDoTipo'

const MAXIMO_DE_LETRAS = 140

type Props = {
  registro: Entry
  /** Sem ele, a linha não mostra a data. No Diário, ela já está no título do dia. */
  hoje?: IsoDate
  aoTocar: () => void
}

/** Um registro em uma lista. O leitor de tela lê a linha de uma vez, e o toque abre o detalhe. */
export function LinhaDoRegistro({ registro, hoje, aoTocar }: Props) {
  const cores = useCores()
  const textos = useTextos()
  const { type: tipo, date: data, note: nota, waiting: aguardandoResposta } = registro

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={textos.diario.abrir}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: cores.destaqueSuave }]}
    >
      <View style={[estilos.desenho, { backgroundColor: cores.suave }]}>
        <DesenhoDoTipo tipo={tipo} tamanho={24} />
      </View>
      <View style={estilos.conteudo}>
        <View style={estilos.topo}>
          <Texto variante="rotulo" estilo={estilos.titulo}>
            {textos.entry.types[tipo].title}
          </Texto>
          {hoje && (
            <Texto variante="apoio" cor="textoSecundario">
              {textos.datas.curta(data, hoje)}
            </Texto>
          )}
        </View>
        {nota && (
          <Texto variante="apoio" cor="textoSecundario">
            {excerpt(nota, MAXIMO_DE_LETRAS)}
          </Texto>
        )}
        {aguardandoResposta && (
          <Etiqueta tom="aguardando" icone={Clock3} texto={textos.entry.waiting} />
        )}
      </View>
      <Icone desenho={ChevronRight} cor="contorno" />
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  linha: {
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO.m,
    borderRadius: RAIO.campo,
  },
  desenho: { alignSelf: 'flex-start', padding: ESPACO.p, borderRadius: RAIO.campo },
  conteudo: { flex: 1, gap: ESPACO.pp },
  topo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: ESPACO.p,
  },
  titulo: { flexShrink: 1 },
})
