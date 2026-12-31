import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'

import {
  ajustarResumo,
  editarItem,
  esconderItem,
  mostrarItem,
  SEM_AJUSTES,
  tirarEdicao,
  type ItemAjustado,
} from '@/domain/ajustes-do-resumo'
import { dataDe, type Data } from '@/domain/data'
import { paginarResumo } from '@/domain/pagina-do-resumo'
import { periodoPronto, type Periodo, type PeriodoPronto } from '@/domain/periodo'
import {
  montarResumo,
  SECOES_DO_RESUMO,
  type DadosDoResumo,
  type SecaoOpcional,
} from '@/domain/resumo'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/** Antes de qualquer resposta possível: a tela lê tudo, e trocar o período não espera o banco. */
const DESDE_SEMPRE: Data = '1970-01-01'

export const SECOES_OPCIONAIS = SECOES_DO_RESUMO.filter(
  (id): id is SecaoOpcional => id !== 'funcionou',
)

export type EscolhaDePeriodo = PeriodoPronto | 'datas'

const diaDeAgora = () => dataDe(new Date())

/**
 * O resumo que a família está montando. As escolhas e os ajustes ficam só na memória: aqui o diário é
 * lido e nunca escrito.
 */
export function useReuniao() {
  const { id: perfilId, apelido, anoEscolar } = usePerfil()
  const { localidade, textos } = useLocalidade()
  const { registros, metas, apoios, revisoes } = useRepositorios()
  const [hoje, setHoje] = useState(diaDeAgora)
  const [lidos, setLidos] = useState<Omit<DadosDoResumo, 'apelido' | 'anoEscolar'> | null>(null)
  const [naoLeu, setNaoLeu] = useState(false)
  const [escolha, setEscolha] = useState<EscolhaDePeriodo>('quatro_semanas')
  const [datas, setDatas] = useState<Periodo>(() => periodoPronto('quatro_semanas', hoje))
  const [secoes, setSecoes] = useState<readonly SecaoOpcional[]>(SECOES_OPCIONAIS)
  const [ajustes, setAjustes] = useState(SEM_AJUSTES)
  const ultimaLeitura = useRef(0)

  const ler = useCallback(async () => {
    const leitura = ++ultimaLeitura.current
    const agora = diaDeAgora()
    setHoje(agora)
    try {
      const [listaDeRegistros, listaDeMetas, listaDeApoios, listaDeRevisoes] = await Promise.all([
        registros.listar(perfilId),
        metas.listar(perfilId),
        apoios.listar(perfilId),
        revisoes.listar(perfilId, DESDE_SEMPRE, agora),
      ])
      if (leitura !== ultimaLeitura.current) return
      setLidos({
        registros: listaDeRegistros,
        metas: listaDeMetas,
        apoios: listaDeApoios,
        revisoes: listaDeRevisoes,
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

  const { inicio, fim } = escolha === 'datas' ? datas : periodoPronto(escolha, hoje)

  const original = useMemo(
    () =>
      lidos &&
      montarResumo(
        { ...lidos, apelido, anoEscolar: localidade.anosEscolares[anoEscolar] ?? '' },
        { inicio, fim, secoes },
        textos,
      ),
    [lidos, apelido, anoEscolar, localidade, inicio, fim, secoes, textos],
  )

  const montado = useMemo(() => {
    if (!original) return null
    const ajustado = ajustarResumo(original, ajustes, textos.resumo.semExemplos)
    return { ...ajustado, pagina: paginarResumo(ajustado.resumo, textos.resumo) }
  }, [original, ajustes, textos])

  return {
    hoje,
    escolha,
    periodo: { inicio, fim },
    /** As datas próprias começam pelo período que já estava à vista. */
    escolherPeriodo(nova: EscolhaDePeriodo) {
      if (nova === 'datas') setDatas({ inicio, fim })
      setEscolha(nova)
    },
    mudarDatas: (mudanca: Partial<Periodo>) => setDatas((atuais) => ({ ...atuais, ...mudanca })),
    secoes,
    escolherSecoes: setSecoes,
    /** Nulo enquanto lê, ou se não deu para ler. */
    montado,
    naoLeu,
    ler,
    esconder: (id: string) => setAjustes((atuais) => esconderItem(atuais, id)),
    mostrar: (id: string) => setAjustes((atuais) => mostrarItem(atuais, id)),
    voltarAoOriginal: (id: string) => setAjustes((atuais) => tirarEdicao(atuais, id)),
    editar(item: ItemAjustado, texto: string) {
      const doDiario = original?.secoes
        .flatMap(({ itens }) => itens)
        .find(({ id }) => id === item.id)
      // Os fatos são os que a família leu ao abrir a edição: o dia pode ter virado com a folha aberta.
      if (doDiario) setAjustes((atuais) => editarItem(atuais, item, doDiario.texto, texto))
    },
  }
}
