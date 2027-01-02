import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'
import { CampoDoApelido } from './CampoDoApelido'
import { useEditarPerfil, usePerfil } from './PortaDoPerfil'

export function FolhaDoApelido({ aoFechar }: { aoFechar: () => void }) {
  const { settings: ajustes, navigation: navegacao } = useTextos()
  const rotulos = ajustes.profile
  const atual = usePerfil().nickname
  const editarPerfil = useEditarPerfil()
  const perguntarAntesDeSair = usePerguntaAntesDeSair()
  const [apelido, setApelido] = useState(atual)
  const [falta, setFalta] = useState(false)
  const [situacao, setSituacao] = useState<'parada' | 'guardando' | 'falhou'>('parada')
  const campo = useRef<ComponentRef<typeof TextInput>>(null)
  const guardando = situacao === 'guardando'

  function fechar() {
    if (guardando) return
    if (apelido.trim() === atual) aoFechar()
    else perguntarAntesDeSair(aoFechar)
  }

  async function guardar() {
    if (apelido.trim() === '') {
      setFalta(true)
      campo.current?.focus()
      return
    }
    setSituacao('guardando')
    try {
      await editarPerfil({ nickname: apelido })
    } catch {
      setSituacao('falhou')
      return
    }
    aoFechar()
  }

  return (
    <Sheet visible title={rotulos.changeNickname} closeText={navegacao.close} onClose={fechar}>
      <CampoDoApelido
        ref={campo}
        valor={apelido}
        aoMudar={(valor) => {
          setApelido(valor)
          setFalta(false)
        }}
        erro={falta ? rotulos.nicknameMissing : undefined}
      />
      {situacao === 'falhou' && <ErrorMessage text={rotulos.saveNicknameFailed} />}
      <Button
        label={guardando ? rotulos.saving : rotulos.save}
        busy={guardando}
        onPress={() => void guardar()}
      />
    </Sheet>
  )
}
