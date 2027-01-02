import { useRef, useState, type ComponentRef, type ReactNode } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { Sheet } from '@/design-system/Sheet'
import { ErrorMessage } from '@/design-system/ErrorMessage'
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
    <Sheet visible title={titulo} closeText={navegacao.fechar} onClose={fechar}>
      <TextField
        ref={campoDoTexto}
        label={textos.texto}
        value={texto}
        onChange={(valor) => {
          aoMudarTexto(valor)
          setTentouSemTexto(false)
        }}
        example={textos.exemploDeTexto}
        error={tentouSemTexto && texto.trim() === '' ? textos.faltaTexto : undefined}
        multiline
      />
      {children}
      {situacao === 'falhou' && <ErrorMessage text={textos.naoGuardou} />}
      <Button
        label={guardando ? textos.guardando : textos.guardar}
        busy={guardando}
        onPress={() => void guardar()}
      />
    </Sheet>
  )
}
