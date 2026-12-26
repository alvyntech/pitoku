import { useState } from 'react'

import { Campo } from '@/design-system/Campo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'

export function TelaNovoRegistro() {
  const { registro } = useTextos()
  const [texto, setTexto] = useState('')
  useConfirmarSaida(texto.trim() !== '')

  return (
    <TelaEmpilhada modal titulo={registro.titulo}>
      <EmConstrucao descricao={registro.descricao} />
      <Campo
        rotulo={registro.oQueAconteceu}
        valor={texto}
        aoMudar={setTexto}
        exemplo={registro.exemplo}
        ajuda={registro.lembreteDeNomes}
        variasLinhas
      />
    </TelaEmpilhada>
  )
}
