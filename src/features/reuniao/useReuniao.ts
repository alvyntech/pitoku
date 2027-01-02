import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'

import {
  adjustSummary,
  editItem,
  hideItem,
  showItem,
  NO_ADJUSTMENTS,
  clearEdit,
  type AdjustedItem,
} from '@/domain/summary-adjustments'
import { dateOf, type IsoDate } from '@/domain/date'
import { paginateSummary } from '@/domain/summary-page'
import { presetPeriod, type Period, type PeriodPreset } from '@/domain/period'
import {
  buildSummary,
  SUMMARY_SECTIONS,
  type SummaryData,
  type OptionalSection,
} from '@/domain/summary'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/** Antes de qualquer resposta possível: a tela lê tudo, e trocar o período não espera o banco. */
const DESDE_SEMPRE: IsoDate = '1970-01-01'

export const SECOES_OPCIONAIS = SUMMARY_SECTIONS.filter(
  (id): id is OptionalSection => id !== 'worked',
)

export type EscolhaDePeriodo = PeriodPreset | 'datas'

const diaDeAgora = () => dateOf(new Date())

/**
 * O resumo que a família está montando. As escolhas e os ajustes ficam só na memória: aqui o diário é
 * lido e nunca escrito.
 */
export function useReuniao() {
  const { id: perfilId, nickname: apelido, grade: anoEscolar } = usePerfil()
  const { localidade, textos } = useLocalidade()
  const {
    entries: registros,
    goals: metas,
    supports: apoios,
    reviews: revisoes,
  } = useRepositorios()
  const [hoje, setHoje] = useState(diaDeAgora)
  const [lidos, setLidos] = useState<Omit<SummaryData, 'nickname' | 'grade'> | null>(null)
  const [naoLeu, setNaoLeu] = useState(false)
  const [escolha, setEscolha] = useState<EscolhaDePeriodo>('four_weeks')
  const [datas, setDatas] = useState<Period>(() => presetPeriod('four_weeks', hoje))
  const [secoes, setSecoes] = useState<readonly OptionalSection[]>(SECOES_OPCIONAIS)
  const [ajustes, setAjustes] = useState(NO_ADJUSTMENTS)
  const ultimaLeitura = useRef(0)

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    const agora = diaDeAgora()
    setHoje(agora)
    try {
      const [listaDeRegistros, listaDeMetas, listaDeApoios, listaDeRevisoes] = await Promise.all([
        registros.list(perfilId),
        metas.list(perfilId),
        apoios.list(perfilId),
        revisoes.list(perfilId, DESDE_SEMPRE, agora),
      ])
      if (leitura !== ultimaLeitura.current) return
      setLidos({
        entries: listaDeRegistros,
        goals: listaDeMetas,
        supports: listaDeApoios,
        reviews: listaDeRevisoes,
      })
      setNaoLeu(false)
    } catch {
      if (leitura !== ultimaLeitura.current) return
      // Uma prévia velha poderia levar à escola algo que a família já corrigiu no diário.
      setLidos(null)
      setNaoLeu(true)
    }
  }, [perfilId, registros, metas, apoios, revisoes])

  useFocusEffect(
    useCallback(() => {
      void ler()
    }, [ler]),
  )

  // O dia pode ter virado com o app em segundo plano.
  useEffect(() => {
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void ler()
    })
    return () => escuta.remove()
  }, [ler])

  const { start: inicio, end: fim } = escolha === 'datas' ? datas : presetPeriod(escolha, hoje)

  const original = useMemo(
    () =>
      lidos &&
      buildSummary(
        { ...lidos, nickname: apelido, grade: localidade.grades[anoEscolar] ?? '' },
        { start: inicio, end: fim, sections: secoes },
        textos,
      ),
    [lidos, apelido, anoEscolar, localidade, inicio, fim, secoes, textos],
  )

  const montado = useMemo(() => {
    if (!original) return null
    const ajustado = adjustSummary(original, ajustes, textos.summary.semExemplos)
    return { ...ajustado, pagina: paginateSummary(ajustado.summary, textos.summary) }
  }, [original, ajustes, textos])

  return {
    hoje,
    escolha,
    periodo: { start: inicio, end: fim },
    /** As datas próprias começam pelo período que já estava à vista. */
    escolherPeriodo(nova: EscolhaDePeriodo) {
      if (nova === 'datas') setDatas({ start: inicio, end: fim })
      setEscolha(nova)
    },
    mudarDatas: (mudanca: Partial<Period>) => setDatas((atuais) => ({ ...atuais, ...mudanca })),
    secoes,
    escolherSecoes: setSecoes,
    /** Nulo enquanto lê, ou se não deu para ler. */
    montado,
    naoLeu,
    ler,
    esconder: (id: string) => setAjustes((atuais) => hideItem(atuais, id)),
    mostrar: (id: string) => setAjustes((atuais) => showItem(atuais, id)),
    voltarAoOriginal: (id: string) => setAjustes((atuais) => clearEdit(atuais, id)),
    editar(item: AdjustedItem, texto: string) {
      const doDiario = original?.sections
        .flatMap(({ items: itens }) => itens)
        .find(({ id }) => id === item.id)
      // Os fatos são os que a família leu ao abrir a edição: o dia pode ter virado com a folha aberta.
      if (doDiario) setAjustes((atuais) => editItem(atuais, item, doDiario.text, texto))
    },
  }
}
