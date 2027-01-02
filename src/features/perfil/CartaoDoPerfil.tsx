import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import Pencil from 'lucide-react-native/icons/pencil'
import { useState } from 'react'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { FolhaDoAno } from './FolhaDoAno'
import { FolhaDoApelido } from './FolhaDoApelido'
import { useEditarPerfil, usePerfil } from './PortaDoPerfil'

/** O perfil em Ajustes. A localidade só aparece: a v1 tem uma, e não há o que escolher. */
export function CartaoDoPerfil() {
  const { localidade, textos } = useLocalidade()
  const { perfil: rotulos } = textos.ajustes
  const { nickname: apelido, grade: anoEscolar } = usePerfil()
  const editarPerfil = useEditarPerfil()
  const [aberta, setAberta] = useState<'apelido' | 'ano' | null>(null)
  const [anoFalhou, setAnoFalhou] = useState(false)

  const fechar = () => setAberta(null)

  async function mudarAno(novo: number) {
    fechar()
    setAnoFalhou(false)
    try {
      await editarPerfil({ grade: novo })
    } catch {
      setAnoFalhou(true)
    }
  }

  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {rotulos.secao}
      </Texto>
      <Texto>{rotulos.apelido(apelido)}</Texto>
      <Botao
        tipo="secundario"
        icone={Pencil}
        rotulo={rotulos.mudarApelido}
        aoTocar={() => setAberta('apelido')}
      />
      <Texto>{rotulos.ano(localidade.grades[anoEscolar] ?? '')}</Texto>
      {anoFalhou && <MensagemDeErro texto={rotulos.naoGuardouAno} />}
      <Botao
        tipo="secundario"
        icone={GraduationCap}
        rotulo={rotulos.mudarAno}
        aoTocar={() => setAberta('ano')}
      />
      <Texto>{rotulos.localidade(localidade.place)}</Texto>
      <Texto variante="apoio" cor="textoSecundario">
        {rotulos.explicaLocalidade(localidade.place)}
      </Texto>

      {aberta === 'apelido' && <FolhaDoApelido aoFechar={fechar} />}
      <FolhaDoAno
        visivel={aberta === 'ano'}
        escolhido={anoEscolar}
        aoEscolher={(ano) => void mudarAno(ano)}
        aoFechar={fechar}
      />
    </Cartao>
  )
}
