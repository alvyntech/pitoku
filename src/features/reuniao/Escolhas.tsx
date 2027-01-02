import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import type { IsoDate } from '@/domain/date'
import { PERIOD_PRESETS, type Period } from '@/domain/period'
import { SUMMARY_SECTIONS, type OptionalSection } from '@/domain/summary'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { SECOES_OPCIONAIS, type EscolhaDePeriodo } from './useReuniao'

type Props = {
  hoje: IsoDate
  escolha: EscolhaDePeriodo
  periodo: Period
  aoEscolherPeriodo: (escolha: EscolhaDePeriodo) => void
  aoMudarDatas: (mudanca: Partial<Period>) => void
  secoes: readonly OptionalSection[]
  aoEscolherSecoes: (secoes: OptionalSection[]) => void
}

/** O período e as seções. As listas abrem em uma folha, para a prévia ficar perto do topo. */
export function Escolhas({
  hoje,
  escolha,
  periodo,
  aoEscolherPeriodo,
  aoMudarDatas,
  secoes,
  aoEscolherSecoes,
}: Props) {
  const { reuniao, datas, hoje: textosDoCalendario, navegacao } = useTextos()
  const [aberta, setAberta] = useState<'periodo' | 'secoes' | null>(null)
  const fechar = () => setAberta(null)

  const nomeDoPeriodo =
    escolha === 'datas' ? reuniao.periodo.datas : reuniao.periodo.prontos[escolha]
  // A primeira seção também conta, porque está sempre no resumo.
  const nomeDasSecoes = reuniao.secoes.escolhidas(secoes.length + 1, SUMMARY_SECTIONS.length)
  const calendario = {
    textoUsar: textosDoCalendario.usarData,
    textoCancelar: textosDoCalendario.cancelar,
    textoFechar: navegacao.fechar,
  }

  return (
    <Cartao>
      <Texto variante="rotulo">{reuniao.periodo.rotulo}</Texto>
      <Botao
        tipo="secundario"
        icone={ChevronDown}
        rotulo={nomeDoPeriodo}
        nomeAcessivel={`${nomeDoPeriodo}. ${reuniao.periodo.rotulo}`}
        aoTocar={() => setAberta('periodo')}
      />
      {escolha === 'datas' && (
        <>
          <SeletorDeData
            {...calendario}
            data={periodo.start}
            ate={periodo.end}
            aoMudar={(inicio) => aoMudarDatas({ start: inicio })}
            rotulo={reuniao.periodo.de(datas.porExtenso(periodo.start, hoje))}
            dica={reuniao.periodo.dicaDoPrimeiro}
            titulo={reuniao.periodo.primeiroDia}
          />
          <SeletorDeData
            {...calendario}
            data={periodo.end}
            desde={periodo.start}
            ate={hoje}
            aoMudar={(fim) => aoMudarDatas({ end: fim })}
            rotulo={reuniao.periodo.ate(datas.porExtenso(periodo.end, hoje))}
            dica={reuniao.periodo.dicaDoUltimo}
            titulo={reuniao.periodo.ultimoDia}
          />
        </>
      )}

      <Texto variante="rotulo">{reuniao.secoes.rotulo}</Texto>
      <Botao
        tipo="secundario"
        icone={ChevronDown}
        rotulo={nomeDasSecoes}
        nomeAcessivel={`${nomeDasSecoes}. ${reuniao.secoes.rotulo}`}
        aoTocar={() => setAberta('secoes')}
      />

      <FolhaInferior
        visivel={aberta === 'periodo'}
        titulo={reuniao.periodo.rotulo}
        textoFechar={navegacao.fechar}
        aoFechar={fechar}
      >
        <ListaDeOpcoes<EscolhaDePeriodo>
          rotulo={reuniao.periodo.rotulo}
          opcoes={[
            ...PERIOD_PRESETS.map((valor) => ({ valor, rotulo: reuniao.periodo.prontos[valor] })),
            { valor: 'datas', rotulo: reuniao.periodo.datas },
          ]}
          escolhida={escolha}
          aoEscolher={(nova) => {
            fechar()
            aoEscolherPeriodo(nova)
          }}
        />
      </FolhaInferior>

      <FolhaInferior
        visivel={aberta === 'secoes'}
        titulo={reuniao.secoes.rotulo}
        textoFechar={navegacao.fechar}
        aoFechar={fechar}
      >
        <Texto>{reuniao.secoes.sempre}</Texto>
        <ListaDeOpcoes
          varias
          rotulo={reuniao.secoes.rotulo}
          opcoes={SECOES_OPCIONAIS.map((valor) => ({ valor, rotulo: reuniao.secoes.nomes[valor] }))}
          escolhidas={secoes}
          aoEscolher={aoEscolherSecoes}
        />
      </FolhaInferior>
    </Cartao>
  )
}
