import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'
import { CampoDoApelido } from './CampoDoApelido'
import { useEditarPerfil, usePerfil } from './PortaDoPerfil'

export function FolhaDoApelido({ aoFechar }: { aoFechar: () => void }) {
  const { ajustes, navegacao } = useTextos()
  const rotulos = ajustes.perfil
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
    <FolhaInferior
      visivel
      titulo={rotulos.mudarApelido}
      textoFechar={navegacao.fechar}
      aoFechar={fechar}
    >
      <CampoDoApelido
        ref={campo}
        valor={apelido}
        aoMudar={(valor) => {
          setApelido(valor)
          setFalta(false)
        }}
        erro={falta ? rotulos.faltaApelido : undefined}
      />
      {situacao === 'falhou' && <MensagemDeErro texto={rotulos.naoGuardouApelido} />}
      <Botao
        rotulo={guardando ? rotulos.guardando : rotulos.guardar}
        ocupado={guardando}
        aoTocar={() => void guardar()}
      />
    </FolhaInferior>
  )
}
