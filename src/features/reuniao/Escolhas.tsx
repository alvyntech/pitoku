import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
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
    confirmText: textosDoCalendario.usarData,
    cancelText: textosDoCalendario.cancelar,
    closeText: navegacao.fechar,
  }

  return (
    <Card>
      <AppText variant="label">{reuniao.periodo.rotulo}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={nomeDoPeriodo}
        a11yLabel={`${nomeDoPeriodo}. ${reuniao.periodo.rotulo}`}
        onPress={() => setAberta('periodo')}
      />
      {escolha === 'datas' && (
        <>
          <DatePicker
            {...calendario}
            date={periodo.start}
            to={periodo.end}
            onChange={(inicio) => aoMudarDatas({ start: inicio })}
            label={reuniao.periodo.de(datas.porExtenso(periodo.start, hoje))}
            hint={reuniao.periodo.dicaDoPrimeiro}
            title={reuniao.periodo.primeiroDia}
          />
          <DatePicker
            {...calendario}
            date={periodo.end}
            from={periodo.start}
            to={hoje}
            onChange={(fim) => aoMudarDatas({ end: fim })}
            label={reuniao.periodo.ate(datas.porExtenso(periodo.end, hoje))}
            hint={reuniao.periodo.dicaDoUltimo}
            title={reuniao.periodo.ultimoDia}
          />
        </>
      )}

      <AppText variant="label">{reuniao.secoes.rotulo}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={nomeDasSecoes}
        a11yLabel={`${nomeDasSecoes}. ${reuniao.secoes.rotulo}`}
        onPress={() => setAberta('secoes')}
      />

      <Sheet
        visible={aberta === 'periodo'}
        title={reuniao.periodo.rotulo}
        closeText={navegacao.fechar}
        onClose={fechar}
      >
        <OptionList<EscolhaDePeriodo>
          label={reuniao.periodo.rotulo}
          options={[
            ...PERIOD_PRESETS.map((valor) => ({
              value: valor,
              rotulo: reuniao.periodo.prontos[valor],
            })),
            { value: 'datas', rotulo: reuniao.periodo.datas },
          ]}
          selected={escolha}
          onSelect={(nova) => {
            fechar()
            aoEscolherPeriodo(nova)
          }}
        />
      </Sheet>

      <Sheet
        visible={aberta === 'secoes'}
        title={reuniao.secoes.rotulo}
        closeText={navegacao.fechar}
        onClose={fechar}
      >
        <AppText>{reuniao.secoes.sempre}</AppText>
        <OptionList
          multiple
          label={reuniao.secoes.rotulo}
          options={SECOES_OPCIONAIS.map((valor) => ({
            value: valor,
            rotulo: reuniao.secoes.nomes[valor],
          }))}
          selectedValues={secoes}
          onSelect={aoEscolherSecoes}
        />
      </Sheet>
    </Card>
  )
}
