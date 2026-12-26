import { useRef, useState, type ComponentRef, type ReactNode } from 'react'
import type { TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'

type Props = {
  titulo: string
  textos: {
    texto: string
    exemploDeTexto: string
    faltaTexto: string
    guardar: string
    guardando: string
    naoGuardou: string
  }
  texto: string
  aoMudarTexto: (texto: string) => void
  /** Há algo escrito que ainda não foi guardado. */
  mudou: boolean
  /** Se rejeitar, a folha avisa e mantém o que foi escrito. */
  aoGuardar: () => Promise<void>
  aoFechar: () => void
  /** O que vem entre a frase e o botão de guardar. */
  children?: ReactNode
}

/** O formulário de uma meta ou de um apoio. Só a frase é obrigatória. */
export function FolhaDoPlano({
  titulo,
  textos,
  texto,
  aoMudarTexto,
  mudou,
  aoGuardar,
  aoFechar,
  children,
}: Props) {
  const { navegacao } = useTextos()
  const perguntarAntesDeSair = usePerguntaAntesDeSair()
  const [tentouSemTexto, setTentouSemTexto] = useState(false)
  const [situacao, setSituacao] = useState<'parada' | 'guardando' | 'falhou'>('parada')
  const campoDoTexto = useRef<ComponentRef<typeof TextInput>>(null)
  const guardando = situacao === 'guardando'

  function fechar() {
    if (guardando) return
    if (mudou) perguntarAntesDeSair(aoFechar)
    else aoFechar()
  }

  async function guardar() {
    if (texto.trim() === '') {
      setTentouSemTexto(true)
      campoDoTexto.current?.focus()
      return
    }
    setSituacao('guardando')
    try {
      await aoGuardar()
    } catch {
      setSituacao('falhou')
      return
    }
    aoFechar()
  }

  return (
    <FolhaInferior visivel titulo={titulo} textoFechar={navegacao.fechar} aoFechar={fechar}>
      <Campo
        ref={campoDoTexto}
        rotulo={textos.texto}
        valor={texto}
        aoMudar={(valor) => {
          aoMudarTexto(valor)
          setTentouSemTexto(false)
        }}
        exemplo={textos.exemploDeTexto}
        erro={tentouSemTexto && texto.trim() === '' ? textos.faltaTexto : undefined}
        variasLinhas
      />
      {children}
      {situacao === 'falhou' && <MensagemDeErro texto={textos.naoGuardou} />}
      <Botao
        rotulo={guardando ? textos.guardando : textos.guardar}
        ocupado={guardando}
        aoTocar={() => void guardar()}
      />
    </FolhaInferior>
  )
}
