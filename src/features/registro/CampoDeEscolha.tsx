import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

const NENHUMA = ''

type Props<Valor extends string> = {
  rotulo: string
  opcoes: readonly { valor: Valor; rotulo: string }[]
  escolhida: Valor | null
  aoEscolher: (valor: Valor | null) => void
}

/** Uma escolha que pode ficar em branco. A lista abre em uma folha, para o formulário caber na tela. */
export function CampoDeEscolha<Valor extends string>({
  rotulo,
  opcoes,
  escolhida,
  aoEscolher,
}: Props<Valor>) {
  const { entry: registro, navegacao } = useTextos()
  const [aberta, setAberta] = useState(false)
  const valor = opcoes.find((opcao) => opcao.valor === escolhida)?.rotulo ?? registro.naoInformado

  return (
    <View style={estilos.grupo}>
      <Texto variante="rotulo">{rotulo}</Texto>
      <Botao
        tipo="secundario"
        icone={ChevronDown}
        rotulo={valor}
        nomeAcessivel={`${valor}. ${rotulo}`}
        aoTocar={() => {
          Keyboard.dismiss()
          setAberta(true)
        }}
      />
      <FolhaInferior
        visivel={aberta}
        titulo={registro.escolhaUmaOpcao}
        textoFechar={navegacao.fechar}
        aoFechar={() => setAberta(false)}
      >
        <ListaDeOpcoes<Valor | typeof NENHUMA>
          rotulo={rotulo}
          opcoes={[{ valor: NENHUMA, rotulo: registro.naoInformado }, ...opcoes]}
          escolhida={escolhida ?? NENHUMA}
          aoEscolher={(nova) => {
            setAberta(false)
            aoEscolher(nova === NENHUMA ? null : nova)
          }}
        />
      </FolhaInferior>
    </View>
  )
}

const estilos = StyleSheet.create({ grupo: { gap: ESPACO.p } })
