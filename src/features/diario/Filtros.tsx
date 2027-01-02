import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { SPACE } from '@/design-system/tokens'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import type { Filtro } from './useDiario'

const TODOS = ''

type Props = {
  filtro: Filtro
  aoFiltrar: (mudanca: Partial<Filtro>) => void
  aoLimpar: () => void
}

/** Os dois filtros valem juntos. O tipo abre em uma folha, para a lista não ficar longe do topo. */
export function Filtros({ filtro, aoFiltrar, aoLimpar }: Props) {
  const { diario, entry: registro, navegacao } = useTextos()
  const [aberta, setAberta] = useState(false)
  const tipo = filtro.tipo ? registro.types[filtro.tipo].title : diario.todosOsTipos

  return (
    <View style={estilos.filtros}>
      <OptionList
        multiple
        label={diario.filtrar}
        options={[{ value: 'waiting', rotulo: registro.waiting }]}
        selectedValues={filtro.aguardando ? ['waiting'] : []}
        onSelect={(marcadas) => aoFiltrar({ aguardando: marcadas.length > 0 })}
      />
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={tipo}
        a11yLabel={`${tipo}. ${diario.tipo}`}
        onPress={() => setAberta(true)}
      />
      {(filtro.tipo || filtro.aguardando) && (
        <Button variant="text" label={diario.limpar} onPress={aoLimpar} />
      )}
      <Sheet
        visible={aberta}
        title={diario.filtrar}
        closeText={navegacao.fechar}
        onClose={() => setAberta(false)}
      >
        <OptionList<EntryType | typeof TODOS>
          label={diario.tipo}
          options={[
            { value: TODOS, rotulo: diario.todosOsTipos },
            ...ENTRY_TYPES.map((valor) => ({ value: valor, rotulo: registro.types[valor].title })),
          ]}
          selected={filtro.tipo ?? TODOS}
          onSelect={(novo) => {
            setAberta(false)
            aoFiltrar({ tipo: novo === TODOS ? null : novo })
          }}
        />
      </Sheet>
    </View>
  )
}

const estilos = StyleSheet.create({ filtros: { gap: SPACE.s } })
