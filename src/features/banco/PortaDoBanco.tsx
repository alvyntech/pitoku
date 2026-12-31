import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Alert } from 'react-native'

import { podeRecomecar, type Abertura } from '@/data/banco/abertura'
import { abrirBanco, pedirApagamento, type Banco } from '@/data/banco/banco'
import { trocarDiario, type DiarioConferido } from '@/data/copia/diario'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaApagando } from './TelaApagando'
import { TelaBancoIndisponivel } from './TelaBancoIndisponivel'

type ApagarTudo = (aoComecar: () => void) => Promise<void>
type Recomecar = (
  copia: DiarioConferido | null,
  aindaNaoAbre: () => Promise<boolean>,
) => Promise<void>
type Aviso = { titulo: string; mensagem: string }

const ContextoDoBanco = createContext<Banco | null>(null)
const ContextoDeApagar = createContext<ApagarTudo | null>(null)
const ContextoDeRecomecar = createContext<Recomecar | null>(null)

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

const avisarPeloSistema = ({ titulo, mensagem }: Aviso) => Alert.alert(titulo, mensagem)

/**
 * Só mostra o app com o banco aberto e cifrado. Se não abrir, explica, e só apaga o que não abre depois
 * de duas confirmações da família.
 */
export function PortaDoBanco({ children, aoAbrir }: Props) {
  const [abertura, setAbertura] = useState<Abertura<Banco> | null>(null)
  const [tentando, setTentando] = useState(false)
  const [apagando, setApagando] = useState(false)
  const { apagar, banco: textos, copia: textosDaCopia } = useTextos()
  /** Uma cópia já conferida, à espera do diário vazio. Se o app fechar antes, a família a traz de novo. */
  const copiaEmEspera = useRef<DiarioConferido | null>(null)
  /** Um pedido por vez. O segundo apagaria o diário que o primeiro acabou de criar. */
  const recomecando = useRef(false)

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
    const aviso = await reabrir(faltavaApagar)
    setTentando(false)
    if (aviso) avisarPeloSistema(aviso)
  }

  /** Abre e, se havia um pedido de apagar, diz como ele terminou. A cópia entra antes de as telas lerem. */
  async function reabrir(terminaDeApagar: boolean): Promise<Aviso | null> {
    const resultado = await abrirSemRejeitar()
    const aviso = await comoTerminou(resultado, terminaDeApagar)
    terminarDeAbrir(resultado)
    return aviso
  }

  async function comoTerminou(
    resultado: Abertura<Banco>,
    terminaDeApagar: boolean,
  ): Promise<Aviso | null> {
    if (faltaApagar(resultado)) return null
    const copia = copiaEmEspera.current
    // Vale também se o diário novo não abrir.
    if (!copia) return terminaDeApagar ? apagar.apagado : null
    if (resultado.tipo === 'falha') return null
    copiaEmEspera.current = null
    try {
      await trocarDiario(resultado.banco, copia)
      return textosDaCopia.trazer.restaurada
    } catch {
      return textos.copiaNaoEntrou
    }
  }

  async function apagarEReabrir(copia: DiarioConferido | null, aoComecar?: () => void) {
    await pedirApagamento()
    copiaEmEspera.current = copia
    aoComecar?.()
    setApagando(true)
    const aviso = await reabrir(true)
    setApagando(false)
    // Avisa pelo sistema, porque a tela que apagou já saiu.
    if (aviso) avisarPeloSistema(aviso)
  }

  const apagarTudo: ApagarTudo = (aoComecar) => apagarEReabrir(null, aoComecar)

  const recomecar: Recomecar = async (copia, aindaNaoAbre) => {
    if (recomecando.current) return
    recomecando.current = true
    try {
      if (await aindaNaoAbre()) await apagarEReabrir(copia)
    } finally {
      recomecando.current = false
    }
  }

  // A falha pode ter sido passageira, ou agora ser outra, em que apagar não é a saída.
  async function aindaNaoAbre(): Promise<boolean> {
    const resultado = await abrirSemRejeitar()
    if (resultado.tipo === 'falha' && podeRecomecar(resultado.falha)) return true
    terminarDeAbrir(resultado)
    if (resultado.tipo === 'aberto') avisarPeloSistema(textos.voltouAAbrir)
    return false
  }

  if (abertura === null) return null
  if (apagando) return <TelaApagando />

  if (abertura.tipo === 'falha') {
    return (
      <TelaBancoIndisponivel
        // Outra falha, outra tela: uma folha aberta não volta sozinha.
        key={abertura.falha}
        falha={abertura.falha}
        depoisDeApagar={abertura.depoisDeApagar}
        tentando={tentando}
        aoTentarDeNovo={() => void tentarDeNovo()}
        aoRecomecar={(copia) => recomecar(copia, aindaNaoAbre)}
      />
    )
  }

  return (
    <ContextoDeApagar value={apagarTudo}>
      <ContextoDeRecomecar value={recomecar}>
        <ContextoDoBanco value={abertura.banco}>{children}</ContextoDoBanco>
      </ContextoDeRecomecar>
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

/**
 * Para quando o banco abre, mas o diário não pode ser lido. Apaga tudo e começa outro, com a cópia ou
 * vazio. `aindaNaoAbre` roda antes: se responder `false`, nada é apagado. Pergunte antes de chamar.
 */
export function useRecomecar(): Recomecar {
  const recomecar = use(ContextoDeRecomecar)
  if (!recomecar) throw new Error('useRecomecar precisa estar dentro de PortaDoBanco')
  return recomecar
}

/** O banco aberto. Só funciona dentro de `PortaDoBanco`. */
export function useBanco(): Banco {
  const banco = use(ContextoDoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de PortaDoBanco')
  return banco
}
