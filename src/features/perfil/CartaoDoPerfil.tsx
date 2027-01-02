import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import Pencil from 'lucide-react-native/icons/pencil'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { FolhaDoAno } from './FolhaDoAno'
import { FolhaDoApelido } from './FolhaDoApelido'
import { useEditarPerfil, usePerfil } from './PortaDoPerfil'

/** O perfil em Ajustes. A localidade só aparece: a v1 tem uma, e não há o que escolher. */
export function CartaoDoPerfil() {
  const { localidade, textos } = useLocalidade()
  const { profile: rotulos } = textos.settings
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
    <Card>
      <AppText variant="section" header>
        {rotulos.section}
      </AppText>
      <AppText>{rotulos.nickname(apelido)}</AppText>
      <Button
        variant="secondary"
        icon={Pencil}
        label={rotulos.changeNickname}
        onPress={() => setAberta('apelido')}
      />
      <AppText>{rotulos.grade(localidade.grades[anoEscolar] ?? '')}</AppText>
      {anoFalhou && <ErrorMessage text={rotulos.saveGradeFailed} />}
      <Button
        variant="secondary"
        icon={GraduationCap}
        label={rotulos.changeGrade}
        onPress={() => setAberta('ano')}
      />
      <AppText>{rotulos.region(localidade.place)}</AppText>
      <AppText variant="caption" color="textSecondary">
        {rotulos.regionExplanation(localidade.place)}
      </AppText>

      {aberta === 'apelido' && <FolhaDoApelido aoFechar={fechar} />}
      <FolhaDoAno
        visivel={aberta === 'ano'}
        escolhido={anoEscolar}
        aoEscolher={(ano) => void mudarAno(ano)}
        aoFechar={fechar}
      />
    </Card>
  )
}
