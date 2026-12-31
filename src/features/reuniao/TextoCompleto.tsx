import { StyleSheet, View } from 'react-native'

import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { textoDoResumo, type Resumo } from '@/domain/resumo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Tudo o que o resumo tem, com a letra do sistema e sem os cortes da folha. */
export function TextoCompleto({ resumo, aoFechar }: { resumo: Resumo; aoFechar: () => void }) {
  const { reuniao, navegacao } = useTextos()

  return (
    <FolhaInferior
      visivel
      titulo={reuniao.previa.textoCompleto}
      textoFechar={navegacao.fechar}
      aoFechar={aoFechar}
    >
      {/* Os itens têm uma linha só. No texto, uma linha em branco sempre separa duas partes. */}
      {textoDoResumo(resumo)
        .split('\n\n')
        .map((parte, i) => {
          const [titulo, ...linhas] = parte.split('\n')
          return (
            <View key={i} style={estilos.parte}>
              <Texto
                variante={linhas.length > 0 ? 'rotulo' : 'corpo'}
                cabecalho={linhas.length > 0}
              >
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
