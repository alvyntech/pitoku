import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { ESPACO } from '@/design-system/tokens'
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
      <ListaDeOpcoes
        varias
        rotulo={diario.filtrar}
        opcoes={[{ valor: 'aguardando', rotulo: registro.waiting }]}
        escolhidas={filtro.aguardando ? ['aguardando'] : []}
        aoEscolher={(marcadas) => aoFiltrar({ aguardando: marcadas.length > 0 })}
      />
      <Botao
        tipo="secundario"
        icone={ChevronDown}
        rotulo={tipo}
        nomeAcessivel={`${tipo}. ${diario.tipo}`}
        aoTocar={() => setAberta(true)}
      />
      {(filtro.tipo || filtro.aguardando) && (
        <Botao tipo="texto" rotulo={diario.limpar} aoTocar={aoLimpar} />
      )}
      <FolhaInferior
        visivel={aberta}
        titulo={diario.filtrar}
        textoFechar={navegacao.fechar}
        aoFechar={() => setAberta(false)}
      >
        <ListaDeOpcoes<EntryType | typeof TODOS>
          rotulo={diario.tipo}
          opcoes={[
            { valor: TODOS, rotulo: diario.todosOsTipos },
            ...ENTRY_TYPES.map((valor) => ({ valor, rotulo: registro.types[valor].title })),
          ]}
          escolhida={filtro.tipo ?? TODOS}
          aoEscolher={(novo) => {
            setAberta(false)
            aoFiltrar({ tipo: novo === TODOS ? null : novo })
          }}
        />
      </FolhaInferior>
    </View>
  )
}

const estilos = StyleSheet.create({ filtros: { gap: ESPACO.p } })
