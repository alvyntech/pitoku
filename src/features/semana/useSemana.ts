import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { dataDe, inicioDaSemana, somarDias, type Data } from '@/domain/data'
import type { Apoio, Resposta, RevisaoSemanal } from '@/domain/plano'
import { comResposta, historicoDasSemanas, revisaoDaSemana } from '@/domain/revisao'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/** Antes de qualquer resposta possível: a tela lê o histórico inteiro. */
const DESDE_SEMPRE: Data = '1970-01-01'

const diaDeAgora = () => dataDe(new Date())
const chaveDaFalha = (semana: Data, apoioId: string) => `${semana} ${apoioId}`

/** A semana à vista, as respostas dela e as semanas anteriores. */
export function useSemana() {
  const { id: perfilId } = usePerfil()
  const { apoios: repositorioDeApoios, revisoes: repositorioDeRevisoes } = useRepositorios()
  const [hoje, setHoje] = useState(diaDeAgora)
  /** Nula acompanha a semana atual, mesmo quando ela vira com a tela aberta. */
  const [escolhida, setEscolhida] = useState<Data | null>(null)
  const [dados, setDados] = useState<{ apoios: Apoio[]; revisoes: RevisaoSemanal[] } | null>(null)
  const [naoLeu, setNaoLeu] = useState(false)
  /** As respostas que não deu para guardar, por semana e apoio. */
  const [falhas, setFalhas] = useState<readonly string[]>([])
  const ultimaLeitura = useRef(0)

  const semanaAtual = inicioDaSemana(hoje)
  const semana = escolhida ?? semanaAtual

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    // Uma leitura que começou antes de guardar não pode trazer de volta a resposta antiga.
    const valeAinda = () => leitura === ultimaLeitura.current
    try {
      const [apoios, revisoes] = await Promise.all([
        repositorioDeApoios.listar(perfilId),
        repositorioDeRevisoes.listar(perfilId, DESDE_SEMPRE, diaDeAgora()),
      ])
      if (!valeAinda()) return
      setDados({ apoios, revisoes })
      setNaoLeu(false)
    } catch {
      if (valeAinda()) setNaoLeu(true)
    }
  }, [perfilId, repositorioDeApoios, repositorioDeRevisoes])

  const atualizar = useCallback(() => {
    setHoje(diaDeAgora())
    void ler()
  }, [ler])

  useFocusEffect(
    useCallback(() => {
      let virada: ReturnType<typeof setTimeout>
      const esperarVirada = () => {
        const agora = new Date()
        const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1)
        virada = setTimeout(() => {
          setHoje(diaDeAgora())
          esperarVirada()
        }, amanha.getTime() - agora.getTime())
      }
      atualizar()
      esperarVirada()
      return () => clearTimeout(virada)
    }, [atualizar]),
  )

  useEffect(() => {
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar()
    })
    return () => escuta.remove()
  }, [atualizar])

  /** Os toques entram na fila do banco e nenhum se perde. Nulo deixa o apoio sem resposta. */
  async function responder(apoioId: string, resposta: Resposta | null) {
    const chave = chaveDaFalha(semana, apoioId)
    const tirarFalha = () => setFalhas((atuais) => atuais.filter((outra) => outra !== chave))
    tirarFalha()
    try {
      if (resposta === null) await repositorioDeRevisoes.limpar(apoioId, semana)
      else await repositorioDeRevisoes.responder(apoioId, semana, resposta)
      // Em toques seguidos, o anterior pode ter falhado depois que este começou.
      tirarFalha()
      ultimaLeitura.current++
      setDados(
        (atual) =>
          atual && { ...atual, revisoes: comResposta(atual.revisoes, apoioId, semana, resposta) },
      )
    } catch {
      setFalhas((atuais) => [...atuais, chave])
    }
  }

  const irPara = (outra: Data) => setEscolhida(outra < semanaAtual ? outra : null)

  return {
    hoje,
    semana,
    ehAtual: semana === semanaAtual,
    irPara,
    irParaAnterior: () => irPara(somarDias(semana, -7)),
    irParaSeguinte: () => irPara(somarDias(semana, 7)),
    voltarParaEsta: () => irPara(semanaAtual),
    /** Nulos enquanto lê. */
    itens: dados && revisaoDaSemana(dados.apoios, dados.revisoes, semana),
    historico: dados && historicoDasSemanas(dados.apoios, dados.revisoes, hoje),
    responder,
    /** Se a última resposta deste apoio, na semana à vista, não foi guardada. */
    naoGuardou: (apoioId: string) => falhas.includes(chaveDaFalha(semana, apoioId)),
    naoLeu,
    ler,
  }
}
