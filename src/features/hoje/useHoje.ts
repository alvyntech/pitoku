import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react'
import { AppState } from 'react-native'

import type { RegistroApagado } from '@/data/repositorios/registros'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

const QUANTOS_ULTIMOS = 3

type Aviso =
  | { tipo: 'guardado'; registro: Entry }
  | { tipo: 'jaGuardado'; date: IsoDate }
  /** O que saiu do banco fica só aqui, na memória, até o aviso fechar ou outro registro ser guardado. */
  | { tipo: 'desfeito'; apagado: RegistroApagado }
  | { tipo: 'devolvido' }
type Falha = 'naoLeu' | 'jaGuardado' | 'naoGuardou' | 'naoDesfez' | 'naoDevolveu'
type Listas = { aguardando: Entry[]; ultimos: Entry[] }

const diaDeAgora = () => dateOf(new Date())

/** O dia escolhido, os registros da tela Hoje e o Dia completo, que é guardado sem formulário. */
export function useHoje() {
  const { id: perfilId } = usePerfil()
  const { registros } = useRepositorios()
  const [dia, setDia] = useState<{ hoje: IsoDate; escolhida: IsoDate | null }>(() => ({
    hoje: diaDeAgora(),
    escolhida: null,
  }))
  const [listas, setListas] = useState<Listas | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [falha, setFalha] = useState<Falha | null>(null)
  const ultimaLeitura = useRef(0)
  const guardando = useRef(false)
  const data = dia.escolhida ?? dia.hoje
  // O formulário volta para cá com o id do que guardou.
  const { guardado } = useLocalSearchParams<{ guardado?: string }>()
  const router = useRouter()

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    // Uma leitura mais antiga que termine depois não pode trazer de volta o que já mudou.
    const valeAinda = () => leitura === ultimaLeitura.current
    try {
      const [aguardando, ultimos] = await Promise.all([
        registros.listar(perfilId, { aguardandoResposta: true }),
        registros.listar(perfilId, { limite: QUANTOS_ULTIMOS }),
      ])
      if (!valeAinda()) return
      setListas({ aguardando, ultimos })
      setFalha((atual) => (atual === 'naoLeu' ? null : atual))
    } catch {
      if (valeAinda()) setFalha('naoLeu')
    }
  }, [perfilId, registros])

  /** O erro de leitura fica: quem o tira é uma leitura que dê certo. */
  const fecharAviso = useCallback(() => {
    setAviso(null)
    setFalha((atual) => (atual === 'naoLeu' ? atual : null))
  }, [])

  /** Se o dia virou, a data escolhida antes não vale mais. */
  const atualizar = useCallback(() => {
    const hoje = diaDeAgora()
    setDia((atual) => (atual.hoje === hoje ? atual : { hoje, escolhida: null }))
    void ler()
  }, [ler])

  // Ao voltar para a tela, outra pode ter mudado os registros. Ao sair, o aviso perde o sentido.
  useFocusEffect(
    useCallback(() => {
      let virada: ReturnType<typeof setTimeout>
      const esperarVirada = () => {
        const agora = new Date()
        const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1)
        virada = setTimeout(() => {
          atualizar()
          esperarVirada()
        }, amanha.getTime() - agora.getTime())
      }
      atualizar()
      esperarVirada()
      return () => {
        clearTimeout(virada)
        fecharAviso()
      }
    }, [atualizar, fecharAviso]),
  )

  useEffect(() => {
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar()
    })
    return () => escuta.remove()
  }, [atualizar])

  useEffect(() => {
    if (!guardado) return
    let montado = true
    registros.porId(guardado).then(
      (registro) => {
        if (!montado) return
        if (registro) setAviso({ tipo: 'guardado', registro })
        // Sem isto, refazer a tela mais tarde confirmaria de novo.
        router.setParams({ guardado: undefined })
      },
      () => undefined, // Já está guardado. Só o aviso não aparece.
    )
    return () => {
      montado = false
    }
  }, [guardado, registros, router])

  /** Uma escrita por vez: dois toques seguidos não guardam o mesmo dia duas vezes. */
  async function escrever(seFalhar: Falha, acao: () => Promise<SetStateAction<Aviso | null>>) {
    if (guardando.current) return
    guardando.current = true
    setFalha(null)
    try {
      setAviso(await acao())
      await ler()
    } catch {
      setFalha(seFalhar)
    } finally {
      guardando.current = false
    }
  }

  const guardarDiaCompleto = () =>
    escrever('naoGuardou', async () => {
      if (await registros.temDiaCompleto(perfilId, data)) {
        if (aviso?.tipo !== 'desfeito') return { tipo: 'jaGuardado', date: data }
        // Nada foi guardado: o Trazer de volta continua, e a mensagem aparece junto dele.
        setFalha('jaGuardado')
        return (atual) => atual
      }
      const registro = await registros.criar(perfilId, { type: 'full_day', date: data })
      return { tipo: 'guardado', registro }
    })

  const desfazer = (registro: Entry) =>
    escrever('naoDesfez', async () => ({
      tipo: 'desfeito',
      apagado: await registros.apagar(registro.id),
    }))

  const devolver = (apagado: RegistroApagado) =>
    escrever('naoDevolveu', async () => {
      await registros.devolver(apagado)
      return { tipo: 'devolvido' }
    })

  return {
    data,
    hoje: dia.hoje,
    escolherData: (escolhida: IsoDate) =>
      setDia(({ hoje }) => ({ hoje, escolhida: escolhida < hoje ? escolhida : null })),
    listas,
    aviso,
    fecharAviso,
    falha,
    ler,
    guardarDiaCompleto,
    desfazer,
    devolver,
  }
}
