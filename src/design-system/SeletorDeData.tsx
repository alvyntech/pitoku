import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import CalendarDays from 'lucide-react-native/icons/calendar-days'
import { useState } from 'react'
import { Platform, useColorScheme } from 'react-native'

import { dateOf, instantOf, type IsoDate } from '@/domain/date'
import { Botao } from './Botao'
import { FolhaInferior } from './FolhaInferior'
import { useCores } from './useCores'

type Props = {
  data: IsoDate
  /** O primeiro dia que dá para escolher. Sem ele, não há limite. */
  desde?: IsoDate
  /** O último dia que dá para escolher. */
  ate: IsoDate
  aoMudar: (data: IsoDate) => void
  /** O que o botão mostra, como “Sexta-feira, 25 de dezembro”. */
  rotulo: string
  dica: string
  titulo: string
  textoUsar: string
  textoCancelar: string
  textoFechar: string
}

/** Um botão que abre o calendário do sistema: um diálogo no Android, uma folha no iPhone. */
export function SeletorDeData({
  data,
  desde,
  ate,
  aoMudar,
  rotulo,
  dica,
  titulo,
  textoUsar,
  textoCancelar,
  textoFechar,
}: Props) {
  const cores = useCores()
  const modo = useColorScheme()
  // No iPhone, a data só muda ao confirmar: trocar de mês no calendário já mudaria o valor.
  const [rascunho, setRascunho] = useState<IsoDate | null>(null)

  const minimumDate = desde === undefined ? undefined : instantOf(desde)

  function abrir() {
    if (Platform.OS !== 'android') return setRascunho(data)
    DateTimePickerAndroid.open({
      mode: 'date',
      value: instantOf(data),
      minimumDate,
      maximumDate: instantOf(ate),
      positiveButton: { label: textoUsar },
      negativeButton: { label: textoCancelar },
      onValueChange: (_, escolhida) => aoMudar(dateOf(escolhida)),
    })
  }

  return (
    <>
      <Botao
        tipo="secundario"
        icone={CalendarDays}
        rotulo={rotulo}
        // Sem o título, quem desliga as dicas do leitor de tela ouviria só uma data.
        nomeAcessivel={`${rotulo}. ${titulo}`}
        dica={dica}
        aoTocar={abrir}
      />
      <FolhaInferior
        visivel={rascunho !== null}
        titulo={titulo}
        textoFechar={textoFechar}
        aoFechar={() => setRascunho(null)}
      >
        {rascunho !== null && (
          <>
            <DateTimePicker
              mode="date"
              display="inline"
              value={instantOf(rascunho)}
              minimumDate={minimumDate}
              maximumDate={instantOf(ate)}
              accentColor={cores.destaque}
              themeVariant={modo === 'dark' ? 'dark' : 'light'}
              onValueChange={(_, escolhida) => setRascunho(dateOf(escolhida))}
            />
            <Botao
              rotulo={textoUsar}
              aoTocar={() => {
                setRascunho(null)
                aoMudar(rascunho)
              }}
            />
          </>
        )}
      </FolhaInferior>
    </>
  )
}
