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
  const { diary: diario, entry: registro, navigation: navegacao } = useTextos()
  const [aberta, setAberta] = useState(false)
  const tipo = filtro.tipo ? registro.types[filtro.tipo].title : diario.allTypes

  return (
    <View style={estilos.filtros}>
      <OptionList
        multiple
        label={diario.filter}
        options={[{ value: 'waiting', label: registro.waiting }]}
        selectedValues={filtro.aguardando ? ['waiting'] : []}
        onSelect={(marcadas) => aoFiltrar({ aguardando: marcadas.length > 0 })}
      />
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={tipo}
        a11yLabel={`${tipo}. ${diario.type}`}
        onPress={() => setAberta(true)}
      />
      {(filtro.tipo || filtro.aguardando) && (
        <Button variant="text" label={diario.clear} onPress={aoLimpar} />
      )}
      <Sheet
        visible={aberta}
        title={diario.filter}
        closeText={navegacao.close}
        onClose={() => setAberta(false)}
      >
        <OptionList<EntryType | typeof TODOS>
          label={diario.type}
          options={[
            { value: TODOS, label: diario.allTypes },
            ...ENTRY_TYPES.map((valor) => ({ value: valor, label: registro.types[valor].title })),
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
