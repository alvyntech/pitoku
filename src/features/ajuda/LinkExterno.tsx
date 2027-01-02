import type { LucideIcon } from 'lucide-react-native'
import ExternalLink from 'lucide-react-native/icons/external-link'
import { Alert, Linking } from 'react-native'

import { Botao } from '@/design-system/Button'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  rotulo: string
  /** O nome do canal ou da fonte. Diferencia os botões no leitor de tela. */
  destino: string
  url: string
  icone?: LucideIcon
  /** O que o toque abre, para o leitor de tela. Sem ela, diz que abre no navegador. */
  dica?: string
  seNaoAbrir?: { titulo: string; mensagem: string }
}

/** Abre no navegador ou, com `mailto:`, no app de e-mail. Se nenhum app puder abrir, mostra o endereço por escrito. */
export function LinkExterno({
  rotulo,
  destino,
  url,
  icone = ExternalLink,
  dica,
  seNaoAbrir,
}: Props) {
  const { ajuda } = useTextos()

  const abrir = () =>
    void Linking.openURL(url).catch(() =>
      Alert.alert(
        seNaoAbrir?.titulo ?? ajuda.linkNaoAbriu.titulo,
        seNaoAbrir?.mensagem ?? ajuda.linkNaoAbriu.mensagem(url),
      ),
    )

  return (
    <Botao
      rotulo={rotulo}
      nomeAcessivel={`${rotulo}: ${destino}`}
      dica={dica ?? ajuda.fontes.dica}
      tipo="secundario"
      icone={icone}
      aoTocar={abrir}
    />
  )
}
