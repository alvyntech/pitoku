import { useState } from 'react'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import type { Data } from '@/domain/data'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { CartaoDoApoio } from './CartaoDoApoio'
import { Historico } from './Historico'
import { TrocaDeSemana } from './TrocaDeSemana'
import { useSemana } from './useSemana'

/** Um toque por apoio, guardado na hora. Não há soma, nota nem lembrete (ADR 0003). */
export function TelaSemana() {
  const { semana: textos } = useTextos()
  const { hoje, semana, itens, historico, ...revisao } = useSemana()
  const [vindasDoHistorico, setVindasDoHistorico] = useState(0)

  const abrirDoHistorico = (outra: Data) => {
    revisao.irPara(outra)
    setVindasDoHistorico((vezes) => vezes + 1)
  }

  return (
    // A `key` refaz a tela no topo: o histórico fica embaixo, longe das respostas da semana aberta.
    <TelaEmpilhada key={vindasDoHistorico} titulo={textos.titulo}>
      <TrocaDeSemana
        hoje={hoje}
        semana={semana}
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
              key={item.apoio.id}
              {...item}
              naoGuardou={revisao.naoGuardou(item.apoio.id)}
              aoResponder={(resposta) => void revisao.responder(item.apoio.id, resposta)}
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
