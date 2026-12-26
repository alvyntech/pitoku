import { useLocalSearchParams } from 'expo-router'
import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { AvisoComDesfazer } from '@/design-system/AvisoComDesfazer'
import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Data } from '@/domain/data'
import type { Registro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { DesenhoDoTipo } from '@/features/registro/DesenhoDoTipo'
import { useRegistro } from './useRegistro'

/** Tudo o que foi guardado em um registro. O que não foi informado não aparece. */
export function TelaRegistro() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { diario, registro: textosDoRegistro, hoje: textosDeHoje } = useTextos()
  const textos = diario.registro
  const { lido, hoje, falha, aviso, ...acoes } = useRegistro(id)
  const registro = lido?.registro
  const erroDeEscrita = falha !== null && falha !== 'naoLeu'

  return (
    <TelaEmpilhada
      titulo={registro ? textosDoRegistro.tipos[registro.tipo].titulo : textos.titulo}
      rodape={
        (aviso || erroDeEscrita) && (
          <View style={estilos.rodape}>
            {erroDeEscrita && <MensagemDeErro texto={textos[falha]} />}
            {aviso && (
              <AvisoComDesfazer
                mensagem={textos[aviso]}
                textoDesfazer={textosDeHoje.desfazer}
                aoDesfazer={aviso === 'marcada' ? () => void acoes.desfazer() : undefined}
                textoFechar={textosDeHoje.fecharAviso}
                aoFechar={acoes.fecharAviso}
              />
            )}
          </View>
        )
      }
    >
      {falha === 'naoLeu' && (
        <Cartao>
          <MensagemDeErro texto={textos.naoLeu} />
          <Botao tipo="secundario" rotulo={diario.tentarDeNovo} aoTocar={() => void acoes.ler()} />
        </Cartao>
      )}
      {lido && !registro && <Texto>{textos.ausente}</Texto>}
      {registro && (
        <>
          <Fatos registro={registro} apoio={lido.apoio} hoje={hoje} />
          {registro.aguardandoResposta && (
            <Resposta
              conversa={registro}
              hoje={hoje}
              aoMarcar={(dia) => void acoes.marcarRespondida(dia)}
            />
          )}
        </>
      )}
    </TelaEmpilhada>
  )
}

type PropsDosFatos = { registro: Registro; apoio: string | null; hoje: Data }

function Fatos({ registro, apoio, hoje }: PropsDosFatos) {
  const { diario, registro: textos, datas } = useTextos()
  const { tipo, data, nota, papel, meio, horasFora, respondidaEm } = registro
  const porExtenso = (dia: Data) => diario.dia(datas.porExtenso(dia, hoje))

  const fatos: [rotulo: string, valor: string | null][] = [
    [diario.registro.data, porExtenso(data)],
    [textos.horasFora, horasFora === null ? null : String(horasFora).replace('.', ',')],
    [textos.meio, meio && textos.meios[meio]],
    [textos.apoio, apoio],
    [
      tipo === 'ficar_em_casa' ? textos.quemPediu : textos.quemParticipou,
      papel && textos.papeis[papel],
    ],
    [textos.perguntas[tipo], nota],
    [diario.registro.respondidaEm, respondidaEm && porExtenso(respondidaEm)],
  ]

  return (
    <Cartao>
      <DesenhoDoTipo tipo={tipo} tamanho={40} />
      {fatos.map(
        ([rotulo, valor]) =>
          valor !== null && (
            <View key={rotulo} accessible style={estilos.fato}>
              <Texto variante="apoio" cor="textoSecundario">
                {rotulo}
              </Texto>
              <Texto>{valor}</Texto>
            </View>
          ),
      )}
    </Cartao>
  )
}

type PropsDaResposta = { conversa: Registro; hoje: Data; aoMarcar: (dia: Data) => void }

/** O dia já vem como hoje: quando a resposta acabou de chegar, basta um toque. */
function Resposta({ conversa, hoje, aoMarcar }: PropsDaResposta) {
  const { diario, registro, datas, hoje: textosDaData, navegacao } = useTextos()
  const textos = diario.registro
  const [escolhido, setEscolhido] = useState<Data | null>(null)
  const dia = escolhido ?? hoje

  return (
    <Cartao>
      <Etiqueta tom="aguardando" icone={Clock3} texto={registro.aguardando} />
      <Texto variante="secao" cabecalho>
        {textos.pergunta}
      </Texto>
      <View style={estilos.data}>
        <Texto variante="rotulo">{textos.dataDaResposta}</Texto>
        <SeletorDeData
          data={dia}
          // A resposta não vem antes da conversa.
          desde={conversa.data < hoje ? conversa.data : hoje}
          ate={hoje}
          aoMudar={setEscolhido}
          rotulo={diario.dia(datas.porExtenso(dia, hoje))}
          dica={textos.dicaDaData}
          titulo={textos.dataDaResposta}
          textoUsar={textosDaData.usarData}
          textoCancelar={textosDaData.cancelar}
          textoFechar={navegacao.fechar}
        />
      </View>
      <Botao icone={Check} rotulo={textos.marcar} aoTocar={() => aoMarcar(dia)} />
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  fato: { gap: ESPACO.pp },
  data: { gap: ESPACO.p },
  rodape: { gap: ESPACO.p, paddingHorizontal: ESPACO.g, paddingVertical: ESPACO.p },
})
