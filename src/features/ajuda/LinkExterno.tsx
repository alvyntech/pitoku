import ExternalLink from 'lucide-react-native/icons/external-link'
import { Alert, Linking } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  rotulo: string
  /** O nome do canal ou da fonte. Diferencia os botões no leitor de tela. */
  destino: string
  url: string
}

/** Abre no navegador. Se nenhum app puder abrir, mostra o endereço por escrito. */
export function LinkExterno({ rotulo, destino, url }: Props) {
  const { ajuda } = useTextos()

  const abrir = () =>
    void Linking.openURL(url).catch(() =>
      Alert.alert(ajuda.linkNaoAbriu.titulo, ajuda.linkNaoAbriu.mensagem(url)),
    )

  return (
    <Botao
      rotulo={rotulo}
      nomeAcessivel={`${rotulo}: ${destino}`}
      dica={ajuda.fontes.dica}
      tipo="secundario"
      icone={ExternalLink}
      aoTocar={abrir}
    />
  )
}
