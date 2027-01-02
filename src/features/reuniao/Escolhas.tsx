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
  const {
    meeting: reuniao,
    dates: datas,
    today: textosDoCalendario,
    navigation: navegacao,
  } = useTextos()
  const [aberta, setAberta] = useState<'periodo' | 'secoes' | null>(null)
  const fechar = () => setAberta(null)

  const nomeDoPeriodo = escolha === 'datas' ? reuniao.period.dates : reuniao.period.presets[escolha]
  // A primeira seção também conta, porque está sempre no resumo.
  const nomeDasSecoes = reuniao.sections.selectedCount(secoes.length + 1, SUMMARY_SECTIONS.length)
  const calendario = {
    confirmText: textosDoCalendario.useDate,
    cancelText: textosDoCalendario.cancel,
    closeText: navegacao.close,
  }

  return (
    <Card>
      <AppText variant="label">{reuniao.period.label}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={nomeDoPeriodo}
        a11yLabel={`${nomeDoPeriodo}. ${reuniao.period.label}`}
        onPress={() => setAberta('periodo')}
      />
      {escolha === 'datas' && (
        <>
          <DatePicker
            {...calendario}
            date={periodo.start}
            to={periodo.end}
            onChange={(inicio) => aoMudarDatas({ start: inicio })}
            label={reuniao.period.from(datas.long(periodo.start, hoje))}
            hint={reuniao.period.firstHint}
            title={reuniao.period.firstDay}
          />
          <DatePicker
            {...calendario}
            date={periodo.end}
            from={periodo.start}
            to={hoje}
            onChange={(fim) => aoMudarDatas({ end: fim })}
            label={reuniao.period.to(datas.long(periodo.end, hoje))}
            hint={reuniao.period.lastHint}
            title={reuniao.period.lastDay}
          />
        </>
      )}

      <AppText variant="label">{reuniao.sections.label}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={nomeDasSecoes}
        a11yLabel={`${nomeDasSecoes}. ${reuniao.sections.label}`}
        onPress={() => setAberta('secoes')}
      />

      <Sheet
        visible={aberta === 'periodo'}
        title={reuniao.period.label}
        closeText={navegacao.close}
        onClose={fechar}
      >
        <OptionList<EscolhaDePeriodo>
          label={reuniao.period.label}
          options={[
            ...PERIOD_PRESETS.map((valor) => ({
              value: valor,
              label: reuniao.period.presets[valor],
            })),
            { value: 'datas', label: reuniao.period.dates },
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
        title={reuniao.sections.label}
        closeText={navegacao.close}
        onClose={fechar}
      >
        <AppText>{reuniao.sections.always}</AppText>
        <OptionList
          multiple
          label={reuniao.sections.label}
          options={SECOES_OPCIONAIS.map((valor) => ({
            value: valor,
            label: reuniao.sections.names[valor],
          }))}
          selectedValues={secoes}
          onSelect={aoEscolherSecoes}
        />
      </Sheet>
    </Card>
  )
}
