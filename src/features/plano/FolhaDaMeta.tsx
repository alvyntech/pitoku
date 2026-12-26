import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import type { DadosDaMeta } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'

type Props = {
  /** A meta a editar. Sem ela, a folha cria uma. */
  meta?: DadosDaMeta
  /** Se rejeitar, a folha avisa e mantém o que foi escrito. */
  aoGuardar: (dados: DadosDaMeta) => Promise<void>
  aoFechar: () => void
}

/** O formulário de uma meta. Monte só enquanto estiver aberto: os campos começam do que está guardado. */
export function FolhaDaMeta({ meta, aoGuardar, aoFechar }: Props) {
  const { formularioDaMeta: textos } = useTextos().plano
  const { navegacao } = useTextos()
  const perguntarAntesDeSair = usePerguntaAntesDeSair()
  const inicial = { texto: meta?.texto ?? '', criterio: meta?.criterio ?? '' }
  const [texto, setTexto] = useState(inicial.texto)
  const [criterio, setCriterio] = useState(inicial.criterio)
  const [faltaTexto, setFaltaTexto] = useState(false)
  const [situacao, setSituacao] = useState<'parada' | 'guardando' | 'falhou'>('parada')
  const campoDoTexto = useRef<ComponentRef<typeof TextInput>>(null)
  const guardando = situacao === 'guardando'
  const mudou = texto.trim() !== inicial.texto.trim() || criterio.trim() !== inicial.criterio.trim()

  function fechar() {
    if (guardando) return
    if (mudou) perguntarAntesDeSair(aoFechar)
    else aoFechar()
  }

  async function guardar() {
    if (texto.trim() === '') {
      setFaltaTexto(true)
      campoDoTexto.current?.focus()
      return
    }
    setSituacao('guardando')
    try {
      await aoGuardar({ texto, criterio })
    } catch {
      setSituacao('falhou')
      return
    }
    aoFechar()
  }

  return (
    <FolhaInferior
      visivel
      titulo={meta ? textos.editar : textos.adicionar}
      textoFechar={navegacao.fechar}
      aoFechar={fechar}
    >
      <Campo
        ref={campoDoTexto}
        rotulo={textos.texto}
        valor={texto}
        aoMudar={(valor) => {
          setTexto(valor)
          setFaltaTexto(false)
        }}
        exemplo={textos.exemploDeTexto}
        erro={faltaTexto ? textos.faltaTexto : undefined}
        variasLinhas
      />
      <Campo
        rotulo={textos.criterio}
        valor={criterio}
        aoMudar={setCriterio}
        exemplo={textos.exemploDeCriterio}
        ajuda={textos.ajudaDoCriterio}
        variasLinhas
      />
      {situacao === 'falhou' && <MensagemDeErro texto={textos.naoGuardou} />}
      <Botao
        rotulo={guardando ? textos.guardando : textos.guardar}
        ocupado={guardando}
        aoTocar={() => void guardar()}
      />
    </FolhaInferior>
  )
}
