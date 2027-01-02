import { useLocalSearchParams, useRouter } from 'expo-router'
import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import Pencil from 'lucide-react-native/icons/pencil'
import Trash2 from 'lucide-react-native/icons/trash-2'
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
  const { diario, entry: textosDoRegistro, hoje: textosDeHoje } = useTextos()
  const textos = diario.registro
  const router = useRouter()
  const { lido, hoje, falha, aviso, ...acoes } = useRegistro(id)
  const registro = lido?.registro
  const erroDeEscrita = falha !== null && falha !== 'naoLeu'
  const apoioDe = (apoioId: string | null) =>
    lido?.apoios.find((apoio) => apoio.id === apoioId)?.text ?? null

  const desfazer =
    aviso === 'marcada'
      ? acoes.desfazerResposta
      : aviso === 'apagado' && acoes.podeDevolver
        ? acoes.devolver
        : undefined

  return (
    <TelaEmpilhada
      titulo={registro ? textosDoRegistro.types[registro.type].title : textos.titulo}
      rodape={
        (aviso || erroDeEscrita) && (
          <View style={estilos.rodape}>
            {erroDeEscrita && <MensagemDeErro texto={textos[falha]} />}
            {aviso && (
              <AvisoComDesfazer
                mensagem={textos[aviso]}
                textoDesfazer={textosDeHoje.desfazer}
                aoDesfazer={desfazer && (() => void desfazer())}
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
      {lido && !registro && <Texto>{acoes.podeDevolver ? textos.prazo : textos.ausente}</Texto>}
      {registro && (
        <>
          <Cartao>
            <DesenhoDoTipo tipo={registro.type} tamanho={40} />
            <Fatos dados={registro} apoio={apoioDe(registro.supportId)} hoje={hoje} />
          </Cartao>
          {registro.waiting && (
            <Resposta
              conversa={registro}
              hoje={hoje}
              aoMarcar={(dia) => void acoes.marcarRespondida(dia)}
            />
          )}
          <Botao
            tipo="secundario"
            icone={Pencil}
            rotulo={textos.editar}
            aoTocar={() => router.navigate({ pathname: '/registro/[id]/editar', params: { id } })}
          />
          <VersoesAnteriores versoes={lido.versoes} apoioDe={apoioDe} hoje={hoje} />
          <Botao
            tipo="texto"
            icone={Trash2}
            rotulo={textos.apagar}
            dica={textos.dicaDeApagar}
            aoTocar={() => void acoes.apagar()}
          />
        </>
      )}
    </TelaEmpilhada>
  )
}

type PropsDaResposta = { conversa: Entry; hoje: IsoDate; aoMarcar: (dia: IsoDate) => void }

/** O dia já vem como hoje: quando a resposta acabou de chegar, basta um toque. */
function Resposta({ conversa, hoje, aoMarcar }: PropsDaResposta) {
  const { diario, entry: registro, datas, hoje: textosDaData, navegacao } = useTextos()
  const textos = diario.registro
  const [escolhido, setEscolhido] = useState<IsoDate | null>(null)
  const dia = escolhido ?? hoje

  return (
    <Cartao>
      <Etiqueta tom="aguardando" icone={Clock3} texto={registro.waiting} />
      <Texto variante="secao" cabecalho>
        {textos.pergunta}
      </Texto>
      <View style={estilos.data}>
        <Texto variante="rotulo">{textos.dataDaResposta}</Texto>
        <SeletorDeData
          data={dia}
          // A resposta não vem antes da conversa.
          desde={conversa.date < hoje ? conversa.date : hoje}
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
  data: { gap: ESPACO.p },
  rodape: { gap: ESPACO.p, paddingHorizontal: ESPACO.g, paddingVertical: ESPACO.p },
})
