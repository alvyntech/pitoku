import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

const NENHUMA = ''

type Props<Valor extends string> = {
  rotulo: string
  opcoes: readonly { value: Valor; rotulo: string }[]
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
  const valor = opcoes.find((opcao) => opcao.value === escolhida)?.rotulo ?? registro.naoInformado

  return (
    <View style={estilos.grupo}>
      <AppText variant="label">{rotulo}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={valor}
        a11yLabel={`${valor}. ${rotulo}`}
        onPress={() => {
          Keyboard.dismiss()
          setAberta(true)
        }}
      />
      <Sheet
        visible={aberta}
        title={registro.escolhaUmaOpcao}
        closeText={navegacao.fechar}
        onClose={() => setAberta(false)}
      >
        <OptionList<Valor | typeof NENHUMA>
          label={rotulo}
          options={[{ value: NENHUMA, rotulo: registro.naoInformado }, ...opcoes]}
          selected={escolhida ?? NENHUMA}
          onSelect={(nova) => {
            setAberta(false)
            aoEscolher(nova === NENHUMA ? null : nova)
          }}
        />
      </Sheet>
    </View>
  )
}

const estilos = StyleSheet.create({ grupo: { gap: SPACE.s } })
