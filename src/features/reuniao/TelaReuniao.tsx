import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import type { AdjustedItem } from '@/domain/summary-adjustments'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'
import { Escolhas } from './Escolhas'
import { FolhaDaEdicao } from './FolhaDaEdicao'
import { ItensDaSecao } from './ItensDaSecao'
import { Previa } from './Previa'
import { useReuniao } from './useReuniao'

/** A família escolhe o que leva e vê a folha antes de qualquer coisa sair do aparelho. */
export function TelaReuniao() {
  const { reuniao } = useTextos()
  const { montado, periodo, ...tela } = useReuniao()
  const [emEdicao, setEmEdicao] = useState<AdjustedItem | null>(null)
  const secoesComItens = montado?.sections.filter(({ items: itens }) => itens.length > 0) ?? []

  return (
    <TelaDeAba titulo={reuniao.titulo}>
      <AppText>{reuniao.introducao}</AppText>
      <Escolhas
        hoje={tela.hoje}
        escolha={tela.escolha}
        periodo={periodo}
        aoEscolherPeriodo={tela.escolherPeriodo}
        aoMudarDatas={tela.mudarDatas}
        secoes={tela.secoes}
        aoEscolherSecoes={tela.escolherSecoes}
      />

      {tela.naoLeu && (
        <Card>
          <ErrorMessage text={reuniao.naoLeu} />
          <Button
            variant="secondary"
            label={reuniao.tentarDeNovo}
            onPress={() => void tela.ler()}
          />
        </Card>
      )}

      {montado && <Previa montado={montado} periodo={periodo} />}

      {montado && secoesComItens.length > 0 && (
        <>
          <AppText variant="section" header>
            {reuniao.itens.titulo}
          </AppText>
          <AppText color="textSecondary">{reuniao.itens.ajuda}</AppText>
          {secoesComItens.map((secao) => (
            <ItensDaSecao
              key={secao.id}
              secao={secao}
              naPagina={montado.pagina.sections.find(({ id }) => id === secao.id)}
              aoEditar={setEmEdicao}
              aoEsconder={tela.esconder}
              aoMostrar={tela.mostrar}
              aoVoltarAoOriginal={tela.voltarAoOriginal}
            />
          ))}
        </>
      )}

      {emEdicao && (
        <FolhaDaEdicao
          item={emEdicao}
          aoUsar={(texto) => tela.editar(emEdicao, texto)}
          aoFechar={() => setEmEdicao(null)}
        />
      )}
    </TelaDeAba>
  )
}
