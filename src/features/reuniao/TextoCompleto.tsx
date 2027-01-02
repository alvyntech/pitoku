import { setStringAsync } from 'expo-clipboard'
import Check from 'lucide-react-native/icons/check'
import Copy from 'lucide-react-native/icons/copy'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { summaryText, type Summary } from '@/domain/summary'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Tudo o que o resumo tem, com a letra do sistema e sem os cortes da folha. */
export function TextoCompleto({ resumo, aoFechar }: { resumo: Summary; aoFechar: () => void }) {
  const { reuniao, navegacao } = useTextos()
  const { copiar } = reuniao
  const texto = summaryText(resumo)
  // Se o diário mudar com a folha aberta, o que está copiado já não é este texto.
  const [copiado, setCopiado] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  const jaCopiou = copiado === texto
  useIosAnnouncement(jaCopiou ? copiar.copiado : undefined)

  async function aoCopiar() {
    setFalhou(false)
    try {
      // Sem mostrar o texto no aviso do Android nem mandar para os outros aparelhos da Apple.
      await setStringAsync(texto, { android: { isSensitive: true }, ios: { localOnly: true } })
      setCopiado(texto)
    } catch {
      setCopiado(null)
      setFalhou(true)
    }
  }

  return (
    <Sheet
      visible
      title={reuniao.previa.textoCompleto}
      closeText={navegacao.fechar}
      onClose={aoFechar}
    >
      <AppText color="textSecondary">{copiar.antes}</AppText>
      {falhou && <ErrorMessage text={copiar.falhou} />}
      <View accessibilityLiveRegion="polite">
        <Button
          variant="secondary"
          icon={jaCopiou ? Check : Copy}
          label={jaCopiou ? copiar.copiado : copiar.copiar}
          onPress={() => void aoCopiar()}
        />
      </View>
      {/* Os itens têm uma linha só. No texto, uma linha em branco sempre separa duas partes. */}
      {texto.split('\n\n').map((parte, i) => {
        const [titulo, ...linhas] = parte.split('\n')
        return (
          <View key={i} style={estilos.parte}>
            <AppText variant={linhas.length > 0 ? 'label' : 'body'} header={linhas.length > 0}>
              {titulo}
            </AppText>
            {linhas.length > 0 && <AppText>{linhas.join('\n')}</AppText>}
          </View>
        )
      })}
    </Sheet>
  )
}

const estilos = StyleSheet.create({ parte: { gap: SPACE.xs } })
