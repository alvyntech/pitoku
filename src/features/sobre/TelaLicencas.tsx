import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Cartao } from '@/design-system/Cartao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Icone } from '@/design-system/Icone'
import { Texto } from '@/design-system/Texto'
import { ESPACO, RAIO, TOQUE_MINIMO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
// Gerado por npm run licencas.
import { bibliotecas, textos } from './licencas.json'

type Biblioteca = (typeof bibliotecas)[number]

export function TelaLicencas() {
  const { sobre, navegacao } = useTextos()
  const [visivel, setVisivel] = useState(false)
  // Continua aqui ao fechar: no iPhone, a folha ainda aparece enquanto some.
  const [escolhida, setEscolhida] = useState<Biblioteca | null>(null)

  const abrir = (biblioteca: Biblioteca) => {
    setEscolhida(biblioteca)
    setVisivel(true)
  }

  return (
    <TelaEmpilhada titulo={sobre.licencas.titulo}>
      <Texto>{sobre.licencas.descricao}</Texto>
      <Cartao>
        {bibliotecas.map((biblioteca, i) => (
          <Linha key={i} {...biblioteca} aoTocar={() => abrir(biblioteca)} />
        ))}
      </Cartao>
      <FolhaInferior
        visivel={visivel}
        titulo={escolhida?.nome ?? ''}
        textoFechar={navegacao.fechar}
        aoFechar={() => setVisivel(false)}
      >
        {/* Um texto por parágrafo, para o leitor de tela não ler tudo de uma vez. */}
        {escolhida &&
          textos[escolhida.texto]!.split('\n\n').map((paragrafo, i) => (
            <Texto key={i} variante="apoio">
              {paragrafo}
            </Texto>
          ))}
      </FolhaInferior>
    </TelaEmpilhada>
  )
}

function Linha({ nome, licenca, aoTocar }: Biblioteca & { aoTocar: () => void }) {
  const cores = useCores()
  const { sobre } = useTextos()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={sobre.licencas.dica}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: cores.destaqueSuave }]}
    >
      <View style={estilos.conteudo}>
        <Texto variante="rotulo">{nome}</Texto>
        <Texto variante="apoio" cor="textoSecundario">
          {licenca}
        </Texto>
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
  conteudo: { flex: 1 },
})
