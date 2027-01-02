import { useRef, type ComponentRef, type ReactNode } from 'react'
import { StyleSheet, View, type TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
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
          <Texto variante="secao" cabecalho>
            {textos.types[tipo].title}
          </Texto>
          <Texto variante="apoio" cor="textoSecundario">
            {textos.types[tipo].quando}
          </Texto>
        </View>
      </View>
      <Botao tipo="texto" rotulo={textos.trocarTipo} aoTocar={aoTrocarTipo} />

      <View style={estilos.grupo}>
        <Texto variante="rotulo">{textos.data}</Texto>
        <SeletorDeData
          data={data}
          ate={hoje}
          aoMudar={(nova) => aoMudar({ date: nova < hoje ? nova : hoje })}
          rotulo={textosDaData.dataEscolhida(datas.porExtenso(data, hoje))}
          dica={textosDaData.dicaDaData}
          titulo={textosDaData.tituloDaData}
          textoUsar={textosDaData.usarData}
          textoCancelar={textosDaData.cancelar}
          textoFechar={navegacao.fechar}
        />
        <Texto variante="apoio" cor="textoSecundario">
          {textos.soAData}
        </Texto>
      </View>

      {usesField(rascunho, 'hoursOut') && (
        <Campo
          ref={campoDasHoras}
          rotulo={textos.horasFora}
          valor={rascunho.hoursOut}
          aoMudar={(horasFora) => aoMudar({ hoursOut: horasFora })}
          exemplo={textos.exemploDeHoras}
          erro={erroDasHoras ? textos.horasInvalidas : undefined}
          teclado={{ inputMode: 'decimal' }}
        />
      )}
      {usesField(rascunho, 'channel') && (
        <CampoDeEscolha
          rotulo={textos.meio}
          opcoes={CHANNELS.map((valor) => ({ valor, rotulo: textos.channels[valor] }))}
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
          opcoes={ROLES.map((valor) => ({ valor, rotulo: textos.roles[valor] }))}
          escolhida={rascunho.role}
          aoEscolher={(papel) => aoMudar({ role: papel })}
        />
      )}
      <Campo
        rotulo={textos.perguntas[tipo]}
        valor={rascunho.note}
        aoMudar={(nota) => aoMudar({ note: nota })}
        exemplo={textos.exemplo}
        ajuda={textos.lembreteDeNomes}
        variasLinhas
      />
      {usesField(rascunho, 'waiting') &&
        (resposta ?? (
          <ListaDeOpcoes
            varias
            rotulo={textos.resposta}
            opcoes={[{ valor: 'aguardando', rotulo: textos.waiting }]}
            escolhidas={rascunho.waiting ? ['aguardando'] : []}
            aoEscolher={(marcadas) => aoMudar({ waiting: marcadas.length > 0 })}
          />
        ))}

      {problema && <MensagemDeErro texto={mensagens[problema]} />}
      <Botao
        rotulo={guardando ? textos.guardando : (textoGuardar ?? textos.guardar)}
        ocupado={guardando}
        aoTocar={() => {
          if (usesField(rascunho, 'hoursOut') && erroDasHoras) campoDasHoras.current?.focus()
          aoGuardar()
        }}
      />
    </>
  )
}

const estilos = StyleSheet.create({
  tipo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO.m },
  nomeDoTipo: { flex: 1, gap: ESPACO.pp },
  grupo: { gap: ESPACO.p },
})
