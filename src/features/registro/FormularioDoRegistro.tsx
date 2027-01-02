import { useRef, type ComponentRef, type ReactNode } from 'react'
import { StyleSheet, View, type TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { isValidHours, usesField, type Draft } from '@/domain/draft'
import { CHANNELS, ROLES } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { CampoDeEscolha } from './CampoDeEscolha'
import { CampoDoApoio } from './CampoDoApoio'
import { DesenhoDoTipo } from './DesenhoDoTipo'
import type { Problema } from './useRascunho'

type Props = {
  rascunho: Draft
  hoje: IsoDate
  /** `respostaAntes` só acontece ao editar: um registro novo não tem o dia da resposta. */
  problema: Problema | 'respostaAntes' | null
  guardando: boolean
  /** Sem ele, “Guardar no diário”. */
  textoGuardar?: string
  /** Entra no lugar de “Aguardando resposta”, quando dá para dizer mais que isso. */
  resposta?: ReactNode
  aoMudar: (mudancas: Partial<Draft>) => void
  aoTrocarTipo: () => void
  aoGuardar: () => void
}

/** Os campos que o tipo pede, e só eles. Quem decide é `FIELDS_BY_TYPE`, no domínio. */
export function FormularioDoRegistro({
  rascunho,
  hoje,
  problema,
  guardando,
  textoGuardar,
  resposta,
  aoMudar,
  aoTrocarTipo,
  aoGuardar,
}: Props) {
  const { entry: textos, hoje: textosDaData, datas, navegacao } = useTextos()
  const campoDasHoras = useRef<ComponentRef<typeof TextInput>>(null)
  const { type: tipo, date: data } = rascunho
  const erroDasHoras = !isValidHours(rascunho.hoursOut)

  const mensagens = {
    horas: textos.confiraAsHoras,
    jaGuardado: textosDaData.jaGuardado,
    naoGuardou: textos.naoGuardou,
    respostaAntes: textos.editar.respostaAntes,
  }

  return (
    <>
      <View style={estilos.tipo}>
        <DesenhoDoTipo tipo={tipo} tamanho={40} />
        <View style={estilos.nomeDoTipo}>
          <AppText variant="section" header>
            {textos.types[tipo].title}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {textos.types[tipo].quando}
          </AppText>
        </View>
      </View>
      <Button variant="text" label={textos.trocarTipo} onPress={aoTrocarTipo} />

      <View style={estilos.grupo}>
        <AppText variant="label">{textos.data}</AppText>
        <DatePicker
          date={data}
          to={hoje}
          onChange={(nova) => aoMudar({ date: nova < hoje ? nova : hoje })}
          label={textosDaData.dataEscolhida(datas.porExtenso(data, hoje))}
          hint={textosDaData.dicaDaData}
          title={textosDaData.tituloDaData}
          confirmText={textosDaData.usarData}
          cancelText={textosDaData.cancelar}
          closeText={navegacao.fechar}
        />
        <AppText variant="caption" color="textSecondary">
          {textos.soAData}
        </AppText>
      </View>

      {usesField(rascunho, 'hoursOut') && (
        <TextField
          ref={campoDasHoras}
          label={textos.horasFora}
          value={rascunho.hoursOut}
          onChange={(horasFora) => aoMudar({ hoursOut: horasFora })}
          example={textos.exemploDeHoras}
          error={erroDasHoras ? textos.horasInvalidas : undefined}
          keyboard={{ inputMode: 'decimal' }}
        />
      )}
      {usesField(rascunho, 'channel') && (
        <CampoDeEscolha
          rotulo={textos.meio}
          opcoes={CHANNELS.map((valor) => ({ value: valor, rotulo: textos.channels[valor] }))}
          escolhida={rascunho.channel}
          aoEscolher={(meio) => aoMudar({ channel: meio })}
        />
      )}
      {usesField(rascunho, 'supportId') && (
        <CampoDoApoio
          escolhido={rascunho.supportId}
          aoEscolher={(apoioId) => aoMudar({ supportId: apoioId })}
        />
      )}
      {usesField(rascunho, 'role') && (
        <CampoDeEscolha
          rotulo={tipo === 'stay_home' ? textos.quemPediu : textos.quemParticipou}
          opcoes={ROLES.map((valor) => ({ value: valor, rotulo: textos.roles[valor] }))}
          escolhida={rascunho.role}
          aoEscolher={(papel) => aoMudar({ role: papel })}
        />
      )}
      <TextField
        label={textos.perguntas[tipo]}
        value={rascunho.note}
        onChange={(nota) => aoMudar({ note: nota })}
        example={textos.exemplo}
        help={textos.lembreteDeNomes}
        multiline
      />
      {usesField(rascunho, 'waiting') &&
        (resposta ?? (
          <OptionList
            multiple
            label={textos.resposta}
            options={[{ value: 'waiting', rotulo: textos.waiting }]}
            selectedValues={rascunho.waiting ? ['waiting'] : []}
            onSelect={(marcadas) => aoMudar({ waiting: marcadas.length > 0 })}
          />
        ))}

      {problema && <ErrorMessage text={mensagens[problema]} />}
      <Button
        label={guardando ? textos.guardando : (textoGuardar ?? textos.guardar)}
        busy={guardando}
        onPress={() => {
          if (usesField(rascunho, 'hoursOut') && erroDasHoras) campoDasHoras.current?.focus()
          aoGuardar()
        }}
      />
    </>
  )
}

const estilos = StyleSheet.create({
  tipo: { flexDirection: 'row', alignItems: 'center', gap: SPACE.m },
  nomeDoTipo: { flex: 1, gap: SPACE.xs },
  grupo: { gap: SPACE.s },
})
