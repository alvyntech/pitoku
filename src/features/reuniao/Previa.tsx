import FileText from 'lucide-react-native/icons/file-text'
import ZoomIn from 'lucide-react-native/icons/zoom-in'
import ZoomOut from 'lucide-react-native/icons/zoom-out'
import { useState } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Botao } from '@/design-system/Botao'
import { Texto } from '@/design-system/Texto'
import { ESPACO, TEXTO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
import { useCores } from '@/design-system/useCores'
import type { ResumoAjustado } from '@/domain/ajustes-do-resumo'
import { FOLHA, type PaginaDoResumo } from '@/domain/pagina-do-resumo'
import type { Periodo } from '@/domain/periodo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Compartilhar } from './Compartilhar'
import { FolhaDaPrevia } from './FolhaDaPrevia'
import { TextoCompleto } from './TextoCompleto'

type Props = { montado: ResumoAjustado & { pagina: PaginaDoResumo }; periodo: Periodo }

/** A folha que a escola vai receber e o que ficou fora dela. */
export function Previa({ montado, periodo }: Props) {
  const { reuniao, resumo: textosDoResumo } = useTextos()
  const cores = useCores()
  const margens = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const [ampliada, setAmpliada] = useState(false)
  const [verTexto, setVerTexto] = useState(false)
  const { pagina, resumo, escondidos, antigas } = montado
  const textos = reuniao.previa

  // Ao abrir, a tela já é lida. O aviso é só para quando algo muda.
  const situacao = [
    `${textosDoResumo.periodo(periodo.inicio, periodo.fim)}.`,
    pagina.aviso ?? textos.cabeTudo,
    escondidos > 0 && textos.escondidos(escondidos),
    antigas > 0 && textos.antigas(antigas),
  ].filter((frase) => frase !== false)
  const paraAnunciar = situacao.join(' ')
  const [aoAbrir] = useState(paraAnunciar)
  const [mudou, setMudou] = useState(false)
  if (!mudou && paraAnunciar !== aoAbrir) setMudou(true)
  useAnuncioNoIOS(mudou ? paraAnunciar : undefined)

  const disponivel = width - margens.left - margens.right - 2 * ESPACO.g - 2 * BORDA
  const inteira = Math.min(disponivel / FOLHA.largura, 1)
  // Ampliada, a letra do papel fica do tamanho da letra do app, com o ajuste do sistema.
  const legivel = (TEXTO.corpo.fontSize * fontScale) / FOLHA.letra.corpo
  const folha = <FolhaDaPrevia pagina={pagina} escala={ampliada ? legivel : inteira} />

  return (
    <View style={estilos.grupo}>
      <Texto variante="secao" cabecalho>
        {textos.titulo}
      </Texto>
      <View accessibilityLiveRegion="polite" style={estilos.situacao}>
        {situacao.map((frase) => (
          <Texto key={frase}>{frase}</Texto>
        ))}
      </View>
      <Botao
        tipo="secundario"
        icone={FileText}
        rotulo={textos.verTexto}
        aoTocar={() => setVerTexto(true)}
      />
      <Botao
        tipo="texto"
        icone={ampliada ? ZoomOut : ZoomIn}
        rotulo={ampliada ? textos.reduzir : textos.ampliar}
        aoTocar={() => setAmpliada(!ampliada)}
      />
      {ampliada && <Texto cor="textoSecundario">{textos.dicaDaFolha}</Texto>}
      <View
        style={[
          estilos.moldura,
          { alignSelf: ampliada ? 'stretch' : 'center', borderColor: cores.contorno },
        ]}
      >
        {ampliada ? <ScrollView horizontal>{folha}</ScrollView> : folha}
      </View>
      <Compartilhar pagina={pagina} />
      {verTexto && <TextoCompleto resumo={resumo} aoFechar={() => setVerTexto(false)} />}
    </View>
  )
}

const BORDA = 1

const estilos = StyleSheet.create({
  grupo: { gap: ESPACO.m },
  situacao: { gap: ESPACO.p },
  moldura: { borderWidth: BORDA },
})
