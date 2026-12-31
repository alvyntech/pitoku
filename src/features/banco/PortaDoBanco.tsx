import { createContext, use, useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { Alert } from 'react-native'

import type { Abertura } from '@/data/banco/abertura'
import { abrirBanco, pedirApagamento, type Banco } from '@/data/banco/banco'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaApagando } from './TelaApagando'
import { TelaBancoIndisponivel } from './TelaBancoIndisponivel'

type ApagarTudo = (aoComecar: () => void) => Promise<void>

const ContextoDoBanco = createContext<Banco | null>(null)
const ContextoDeApagar = createContext<ApagarTudo | null>(null)

// Um erro fora dos casos previstos também vira uma tela com explicação, e não uma tela vazia.
const abrirSemRejeitar = (): Promise<Abertura<Banco>> =>
  abrirBanco().catch(() => ({ tipo: 'falha', falha: 'banco-ilegivel' }))

const faltaApagar = (abertura: Abertura<Banco> | null) =>
  abertura?.tipo === 'falha' && abertura.falha === 'apagar-incompleto'

type Props = {
  children: ReactNode
  /** Depois de cada tentativa de abrir, que pode ter terminado de apagar tudo. */
  aoAbrir?: () => void
}

/** Só mostra o app com o banco aberto e cifrado. Se não abrir, explica e não apaga nada. */
export function PortaDoBanco({ children, aoAbrir }: Props) {
  const [abertura, setAbertura] = useState<Abertura<Banco> | null>(null)
  const [tentando, setTentando] = useState(false)
  const [apagando, setApagando] = useState(false)
  const { apagar } = useTextos()

  function terminarDeAbrir(resultado: Abertura<Banco>) {
    setAbertura(resultado)
    aoAbrir?.()
  }
  const naPrimeiraVez = useEffectEvent(terminarDeAbrir)

  useEffect(() => {
    let montado = true
    void abrirSemRejeitar().then((resultado) => {
      if (montado) naPrimeiraVez(resultado)
    })
    return () => {
      montado = false
    }
  }, [])

  async function tentarDeNovo() {
    const faltavaApagar = faltaApagar(abertura)
    setTentando(true)
    const resultado = await abrirSemRejeitar()
    terminarDeAbrir(resultado)
    setTentando(false)
    if (faltavaApagar) avisarSeApagou(resultado)
  }

  // Avisa pelo sistema, porque a tela que apagou já saiu. Vale também se o diário novo não abrir.
  function avisarSeApagou(resultado: Abertura<Banco>) {
    if (faltaApagar(resultado)) return
    Alert.alert(apagar.apagado.titulo, apagar.apagado.mensagem)
  }

  const apagarTudo: ApagarTudo = async (aoComecar) => {
    await pedirApagamento()
    aoComecar()
    setApagando(true)
    const resultado = await abrirSemRejeitar()
    terminarDeAbrir(resultado)
    setApagando(false)
    avisarSeApagou(resultado)
  }

  if (abertura === null) return null
  if (apagando) return <TelaApagando />

  if (abertura.tipo === 'falha') {
    return (
      <TelaBancoIndisponivel
        falha={abertura.falha}
        depoisDeApagar={abertura.depoisDeApagar}
        tentando={tentando}
        aoTentarDeNovo={() => void tentarDeNovo()}
      />
    )
  }

  return (
    <ContextoDeApagar value={apagarTudo}>
      <ContextoDoBanco value={abertura.banco}>{children}</ContextoDoBanco>
    </ContextoDeApagar>
  )
}

/**
 * Apaga o diário, a chave, a aparência escolhida e os arquivos temporários e recomeça com um diário
 * vazio. Pergunte antes de chamar. Rejeita só se nem começou, e nesse caso nada foi apagado.
 * `aoComecar` roda logo antes de todas as telas saírem.
 */
export function useApagarTudo(): ApagarTudo {
  const apagarTudo = use(ContextoDeApagar)
  if (!apagarTudo) throw new Error('useApagarTudo precisa estar dentro de PortaDoBanco')
  return apagarTudo
}

/** O banco aberto. Só funciona dentro de `PortaDoBanco`. */
export function useBanco(): Banco {
  const banco = use(ContextoDoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de PortaDoBanco')
  return banco
}
