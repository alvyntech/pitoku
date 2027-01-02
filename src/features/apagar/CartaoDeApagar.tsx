import { useRouter } from 'expo-router'
import Trash from 'lucide-react-native/icons/trash-2'

import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { Texto } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada em Ajustes. Só abre a tela: um toque aqui não apaga nada. */
export function CartaoDeApagar() {
  const { apagar } = useTextos()
  const router = useRouter()

  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {apagar.secao}
      </Texto>
      <Texto>{apagar.resumo}</Texto>
      <Botao
        tipo="secundario"
        icone={Trash}
        rotulo={apagar.abrir}
        aoTocar={() => router.navigate('/apagar-tudo')}
      />
    </Cartao>
  )
}
