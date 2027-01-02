import ChevronRight from 'lucide-react-native/icons/chevron-right'
import Clock3 from 'lucide-react-native/icons/clock-3'
import { Pressable, StyleSheet, View } from 'react-native'

import { Tag } from '@/design-system/Tag'
import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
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
  const cores = useColors()
  const textos = useTextos()
  const { type: tipo, date: data, note: nota, waiting: aguardandoResposta } = registro

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={textos.diario.abrir}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: cores.accentSubtle }]}
    >
      <View style={[estilos.desenho, { backgroundColor: cores.subtle }]}>
        <DesenhoDoTipo tipo={tipo} tamanho={24} />
      </View>
      <View style={estilos.conteudo}>
        <View style={estilos.topo}>
          <AppText variant="label" style={estilos.titulo}>
            {textos.entry.types[tipo].title}
          </AppText>
          {hoje && (
            <AppText variant="caption" color="textSecondary">
              {textos.datas.curta(data, hoje)}
            </AppText>
          )}
        </View>
        {nota && (
          <AppText variant="caption" color="textSecondary">
            {excerpt(nota, MAXIMO_DE_LETRAS)}
          </AppText>
        )}
        {aguardandoResposta && <Tag tone="waiting" icon={Clock3} text={textos.entry.waiting} />}
      </View>
      <Icon glyph={ChevronRight} color="outline" />
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  linha: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    borderRadius: RADIUS.field,
  },
  desenho: { alignSelf: 'flex-start', padding: SPACE.s, borderRadius: RADIUS.field },
  conteudo: { flex: 1, gap: SPACE.xs },
  topo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: SPACE.s,
  },
  titulo: { flexShrink: 1 },
})
