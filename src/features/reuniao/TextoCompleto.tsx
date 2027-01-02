import { setStringAsync } from 'expo-clipboard'
import Check from 'lucide-react-native/icons/check'
import Copy from 'lucide-react-native/icons/copy'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
import { textoDoResumo, type Resumo } from '@/domain/summary'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Tudo o que o resumo tem, com a letra do sistema e sem os cortes da folha. */
export function TextoCompleto({ resumo, aoFechar }: { resumo: Resumo; aoFechar: () => void }) {
  const { reuniao, navegacao } = useTextos()
  const { copiar } = reuniao
  const texto = textoDoResumo(resumo)
  // Se o diário mudar com a folha aberta, o que está copiado já não é este texto.
  const [copiado, setCopiado] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  const jaCopiou = copiado === texto
  useAnuncioNoIOS(jaCopiou ? copiar.copiado : undefined)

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
    <FolhaInferior
      visivel
      titulo={reuniao.previa.textoCompleto}
      textoFechar={navegacao.fechar}
      aoFechar={aoFechar}
    >
      <Texto cor="textoSecundario">{copiar.antes}</Texto>
      {falhou && <MensagemDeErro texto={copiar.falhou} />}
      <View accessibilityLiveRegion="polite">
        <Botao
          tipo="secundario"
          icone={jaCopiou ? Check : Copy}
          rotulo={jaCopiou ? copiar.copiado : copiar.copiar}
          aoTocar={() => void aoCopiar()}
        />
      </View>
      {/* Os itens têm uma linha só. No texto, uma linha em branco sempre separa duas partes. */}
      {texto.split('\n\n').map((parte, i) => {
        const [titulo, ...linhas] = parte.split('\n')
        return (
          <View key={i} style={estilos.parte}>
            <Texto variante={linhas.length > 0 ? 'rotulo' : 'corpo'} cabecalho={linhas.length > 0}>
              {titulo}
            </Texto>
            {linhas.length > 0 && <Texto>{linhas.join('\n')}</Texto>}
          </View>
        )
      })}
    </FolhaInferior>
  )
}

const estilos = StyleSheet.create({ parte: { gap: ESPACO.pp } })
