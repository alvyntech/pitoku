import FileText from 'lucide-react-native/icons/file-text'
import ZoomIn from 'lucide-react-native/icons/zoom-in'
import ZoomOut from 'lucide-react-native/icons/zoom-out'
import { useState } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/design-system/Button'
import { AppText } from '@/design-system/AppText'
import { SPACE, TYPOGRAPHY } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { useColors } from '@/design-system/useColors'
import type { AdjustedSummary } from '@/domain/summary-adjustments'
import { PAGE, type SummaryPage } from '@/domain/summary-page'
import type { Period } from '@/domain/period'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Compartilhar } from './Compartilhar'
import { FolhaDaPrevia } from './FolhaDaPrevia'
import { TextoCompleto } from './TextoCompleto'

type Props = { montado: AdjustedSummary & { pagina: SummaryPage }; periodo: Period }

/** A folha que a escola vai receber e o que ficou fora dela. */
export function Previa({ montado, periodo }: Props) {
  const { meeting: reuniao, summary: textosDoResumo } = useTextos()
  const cores = useColors()
  const margens = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const [ampliada, setAmpliada] = useState(false)
  const [verTexto, setVerTexto] = useState(false)
  const { pagina, summary: resumo, hiddenCount: escondidos, staleCount: antigas } = montado
  const textos = reuniao.preview

  // Ao abrir, a tela já é lida. O aviso é só para quando algo muda.
  const situacao = [
    `${textosDoResumo.period(periodo.start, periodo.end)}.`,
    pagina.notice ?? textos.allFits,
    escondidos > 0 && textos.hiddenCount(escondidos),
    antigas > 0 && textos.staleCount(antigas),
  ].filter((frase) => frase !== false)
  const paraAnunciar = situacao.join(' ')
  const [aoAbrir] = useState(paraAnunciar)
  const [mudou, setMudou] = useState(false)
  if (!mudou && paraAnunciar !== aoAbrir) setMudou(true)
  useIosAnnouncement(mudou ? paraAnunciar : undefined)

  const disponivel = width - margens.left - margens.right - 2 * SPACE.l - 2 * BORDA
  const inteira = Math.min(disponivel / PAGE.width, 1)
  // Ampliada, a letra do papel fica do tamanho da letra do app, com o ajuste do sistema.
  const legivel = (TYPOGRAPHY.body.fontSize * fontScale) / PAGE.fontSize.body
  const folha = <FolhaDaPrevia pagina={pagina} escala={ampliada ? legivel : inteira} />

  return (
    <View style={estilos.grupo}>
      <AppText variant="section" header>
        {textos.title}
      </AppText>
      <View accessibilityLiveRegion="polite" style={estilos.situacao}>
        {situacao.map((frase) => (
          <AppText key={frase}>{frase}</AppText>
        ))}
      </View>
      <Button
        variant="secondary"
        icon={FileText}
        label={textos.showText}
        onPress={() => setVerTexto(true)}
      />
      <Button
        variant="text"
        icon={ampliada ? ZoomOut : ZoomIn}
        label={ampliada ? textos.reduce : textos.enlarge}
        onPress={() => setAmpliada(!ampliada)}
      />
      {ampliada && <AppText color="textSecondary">{textos.pageHint}</AppText>}
      <View
        style={[
          estilos.moldura,
          { alignSelf: ampliada ? 'stretch' : 'center', borderColor: cores.outline },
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
  grupo: { gap: SPACE.m },
  situacao: { gap: SPACE.s },
  moldura: { borderWidth: BORDA },
})
