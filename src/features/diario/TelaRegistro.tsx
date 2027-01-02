import { useLocalSearchParams, useRouter } from 'expo-router'
import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import Pencil from 'lucide-react-native/icons/pencil'
import Trash2 from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { DesenhoDoTipo } from '@/features/registro/DesenhoDoTipo'
import { Fatos } from './Fatos'
import { useRegistro } from './useRegistro'
import { VersoesAnteriores } from './VersoesAnteriores'

/** Tudo o que foi guardado em um registro, com as versões anteriores, Editar e Apagar. */
export function TelaRegistro() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { diary: diario, entry: textosDoRegistro, today: textosDeHoje } = useTextos()
  const textos = diario.entry
  const router = useRouter()
  const { lido, hoje, falha, aviso, ...acoes } = useRegistro(id)
  const registro = lido?.registro
  const erroDeEscrita = falha !== null && falha !== 'naoLeu'
  const apoioDe = (apoioId: string | null) =>
    lido?.apoios.find((apoio) => apoio.id === apoioId)?.text ?? null

  const desfazer =
    aviso === 'checked'
      ? acoes.desfazerResposta
      : aviso === 'removed' && acoes.podeDevolver
        ? acoes.devolver
        : undefined

  return (
    <TelaEmpilhada
      titulo={registro ? textosDoRegistro.types[registro.type].title : textos.title}
      rodape={
        (aviso || erroDeEscrita) && (
          <View style={estilos.rodape}>
            {erroDeEscrita && <ErrorMessage text={textos[falha]} />}
            {aviso && (
              <UndoNotice
                message={textos[aviso]}
                undoText={textosDeHoje.undo}
                onUndo={desfazer && (() => void desfazer())}
                closeText={textosDeHoje.closeNotice}
                onClose={acoes.fecharAviso}
              />
            )}
          </View>
        )
      }
    >
      {falha === 'naoLeu' && (
        <Card>
          <ErrorMessage text={textos.loadFailed} />
          <Button variant="secondary" label={diario.retry} onPress={() => void acoes.ler()} />
        </Card>
      )}
      {lido && !registro && (
        <AppText>{acoes.podeDevolver ? textos.deadline : textos.missing}</AppText>
      )}
      {registro && (
        <>
          <Card>
            <DesenhoDoTipo tipo={registro.type} tamanho={40} />
            <Fatos dados={registro} apoio={apoioDe(registro.supportId)} hoje={hoje} />
          </Card>
          {registro.waiting && (
            <Resposta
              conversa={registro}
              hoje={hoje}
              aoMarcar={(dia) => void acoes.marcarRespondida(dia)}
            />
          )}
          <Button
            variant="secondary"
            icon={Pencil}
            label={textos.edit}
            onPress={() => router.navigate({ pathname: '/registro/[id]/editar', params: { id } })}
          />
          <VersoesAnteriores versoes={lido.versoes} apoioDe={apoioDe} hoje={hoje} />
          <Button
            variant="text"
            icon={Trash2}
            label={textos.remove}
            hint={textos.removeHint}
            onPress={() => void acoes.apagar()}
          />
        </>
      )}
    </TelaEmpilhada>
  )
}

type PropsDaResposta = { conversa: Entry; hoje: IsoDate; aoMarcar: (dia: IsoDate) => void }

/** O dia já vem como hoje: quando a resposta acabou de chegar, basta um toque. */
function Resposta({ conversa, hoje, aoMarcar }: PropsDaResposta) {
  const {
    diary: diario,
    entry: registro,
    dates: datas,
    today: textosDaData,
    navigation: navegacao,
  } = useTextos()
  const textos = diario.entry
  const [escolhido, setEscolhido] = useState<IsoDate | null>(null)
  const dia = escolhido ?? hoje

  return (
    <Card>
      <Tag tone="waiting" icon={Clock3} text={registro.waiting} />
      <AppText variant="section" header>
        {textos.question}
      </AppText>
      <View style={estilos.data}>
        <AppText variant="label">{textos.replyDate}</AppText>
        <DatePicker
          date={dia}
          // A resposta não vem antes da conversa.
          from={conversa.date < hoje ? conversa.date : hoje}
          to={hoje}
          onChange={setEscolhido}
          label={diario.day(datas.long(dia, hoje))}
          hint={textos.dateHint}
          title={textos.replyDate}
          confirmText={textosDaData.useDate}
          cancelText={textosDaData.cancel}
          closeText={navegacao.close}
        />
      </View>
      <Button icon={Check} label={textos.mark} onPress={() => aoMarcar(dia)} />
    </Card>
  )
}

const estilos = StyleSheet.create({
  data: { gap: SPACE.s },
  rodape: { gap: SPACE.s, paddingHorizontal: SPACE.l, paddingVertical: SPACE.s },
})
