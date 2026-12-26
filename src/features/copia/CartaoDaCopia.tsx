import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import FileDown from 'lucide-react-native/icons/file-down'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Texto } from '@/design-system/Texto'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada da cópia em Ajustes. */
export function CartaoDaCopia() {
  const { copia } = useTextos()
  const router = useRouter()

  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {copia.secao}
      </Texto>
      <Texto>{copia.descricao}</Texto>
      <Botao
        tipo="secundario"
        icone={Download}
        rotulo={copia.abrirGuardar}
        aoTocar={() => router.navigate('/guardar-copia')}
      />
      <Botao
        tipo="secundario"
        icone={FileDown}
        rotulo={copia.abrirTrazer}
        aoTocar={() => router.navigate('/trazer-copia')}
      />
    </Cartao>
  )
}
