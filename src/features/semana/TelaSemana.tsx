import { useState } from 'react'

import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { MensagemDeErro } from '@/design-system/ErrorMessage'
import { Texto } from '@/design-system/AppText'
import { useAnuncioNoIOS } from '@/design-system/useIosAnnouncement'
import type { IsoDate } from '@/domain/date'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { CartaoDoApoio } from './CartaoDoApoio'
import { Historico } from './Historico'
import { TrocaDeSemana } from './TrocaDeSemana'
import { useSemana } from './useSemana'

/** Um toque por apoio, guardado na hora. Não há soma, nota nem lembrete (ADR 0003). */
export function TelaSemana() {
  const { weeklyReview: textos, datas } = useTextos()
  const { hoje, semana, itens, historico, ...revisao } = useSemana()
  const [vindasDoHistorico, setVindasDoHistorico] = useState(0)

  const periodo = datas.semana(semana, hoje)
  // Ao abrir, o leitor de tela já lê o título. O aviso é só para quando a semana muda. Ele fica aqui, e
  // não na TrocaDeSemana, porque a `key` abaixo a refaz e ela não saberia que a semana mudou.
  const [aoAbrir] = useState(periodo)
  const [mudou, setMudou] = useState(false)
  if (!mudou && periodo !== aoAbrir) setMudou(true)
  useAnuncioNoIOS(mudou ? periodo : undefined)

  const abrirDoHistorico = (outra: IsoDate) => {
    revisao.irPara(outra)
    setVindasDoHistorico((vezes) => vezes + 1)
  }

  return (
    // A `key` refaz a tela no topo: o histórico fica embaixo, longe das respostas da semana aberta.
    <TelaEmpilhada key={vindasDoHistorico} titulo={textos.titulo}>
      <TrocaDeSemana
        periodo={periodo}
        ehAtual={revisao.ehAtual}
        aoVoltar={revisao.irParaAnterior}
        aoAvancar={revisao.irParaSeguinte}
        aoVoltarParaEsta={revisao.voltarParaEsta}
      />

      {revisao.naoLeu && (
        <Cartao>
          <MensagemDeErro texto={textos.naoLeu} />
          <Botao
            tipo="secundario"
            rotulo={textos.tentarDeNovo}
            aoTocar={() => void revisao.ler()}
          />
        </Cartao>
      )}

      {itens && itens.length > 0 && (
        <>
          <Texto variante="secao" cabecalho>
            {textos.pergunta}
          </Texto>
          <Texto cor="textoSecundario">{textos.ajuda}</Texto>
          {itens.map((item) => (
            <CartaoDoApoio
              key={item.support.id}
              {...item}
              naoGuardou={revisao.naoGuardou(item.support.id)}
              aoResponder={(resposta) => void revisao.responder(item.support.id, resposta)}
            />
          ))}
        </>
      )}
      {itens?.length === 0 && <Texto>{textos.semApoios}</Texto>}

      {historico && historico.length > 0 && (
        <Historico semanas={historico} hoje={hoje} aoRever={abrirDoHistorico} />
      )}
    </TelaEmpilhada>
  )
}
