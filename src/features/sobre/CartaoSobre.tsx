import { useRouter } from 'expo-router'
import Info from 'lucide-react-native/icons/info'

import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { Texto } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada em Ajustes. */
export function CartaoSobre() {
  const { sobre } = useTextos()
  const router = useRouter()

  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {sobre.titulo}
      </Texto>
      <Texto>{sobre.resumo}</Texto>
      <Botao
        tipo="secundario"
        icone={Info}
        rotulo={sobre.abrir}
        aoTocar={() => router.navigate('/sobre')}
      />
    </Cartao>
  )
}
