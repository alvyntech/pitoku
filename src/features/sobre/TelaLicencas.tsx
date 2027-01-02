import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Card } from '@/design-system/Card'
import { Sheet } from '@/design-system/Sheet'
import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
// Gerado por npm run licencas.
import { bibliotecas, textos } from './licencas.json'

type Biblioteca = (typeof bibliotecas)[number]

export function TelaLicencas() {
  const { about: sobre, navigation: navegacao } = useTextos()
  const [visivel, setVisivel] = useState(false)
  // Continua aqui ao fechar: no iPhone, a folha ainda aparece enquanto some.
  const [escolhida, setEscolhida] = useState<Biblioteca | null>(null)

  const abrir = (biblioteca: Biblioteca) => {
    setEscolhida(biblioteca)
    setVisivel(true)
  }

  return (
    <TelaEmpilhada titulo={sobre.licenses.title}>
      <AppText>{sobre.licenses.description}</AppText>
      <Card>
        {bibliotecas.map((biblioteca, i) => (
          <Linha key={i} {...biblioteca} aoTocar={() => abrir(biblioteca)} />
        ))}
      </Card>
      <Sheet
        visible={visivel}
        title={escolhida?.nome ?? ''}
        closeText={navegacao.close}
        onClose={() => setVisivel(false)}
      >
        {/* Um texto por parágrafo, para o leitor de tela não ler tudo de uma vez. */}
        {escolhida &&
          textos[escolhida.texto]!.split('\n\n').map((paragrafo, i) => (
            <AppText key={i} variant="caption">
              {paragrafo}
            </AppText>
          ))}
      </Sheet>
    </TelaEmpilhada>
  )
}

function Linha({ nome, licenca, aoTocar }: Biblioteca & { aoTocar: () => void }) {
  const cores = useColors()
  const { about: sobre } = useTextos()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={sobre.licenses.hint}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: cores.accentSubtle }]}
    >
      <View style={estilos.conteudo}>
        <AppText variant="label">{nome}</AppText>
        <AppText variant="caption" color="textSecondary">
          {licenca}
        </AppText>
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
  conteudo: { flex: 1 },
})
