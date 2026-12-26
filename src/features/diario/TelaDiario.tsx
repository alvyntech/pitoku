import { useRouter } from 'expo-router'
import { memo, useCallback } from 'react'
import { SectionList, StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
import type { Registro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'
import { LinhaDoRegistro } from '@/features/registro/LinhaDoRegistro'
import { Filtros } from './Filtros'
import { useDiario, type Filtro } from './useDiario'

/** O diário inteiro, por dia. A lista só monta o que está perto da tela. */
export function TelaDiario() {
  const router = useRouter()
  const { diario: textos, datas } = useTextos()
  const { filtro, filtrar, limpar, lido, dias, naoLeu, ler } = useDiario()

  const abrir = useCallback(
    (id: string) => router.navigate({ pathname: '/registro/[id]', params: { id } }),
    [router],
  )

  return (
    <TelaDeAba
      titulo={textos.titulo}
      lista={(titulo) => (
        <SectionList
          sections={dias}
          keyExtractor={({ id }) => id}
          renderItem={({ item }) => <Item registro={item} aoAbrir={abrir} />}
          renderSectionHeader={({ section: { dia } }) => (
            <View style={estilos.dia}>
              <Texto variante="rotulo" cor="textoSecundario" cabecalho>
                {textos.dia(datas.porExtenso(dia, lido!.hoje))}
              </Texto>
            </View>
          )}
          // Preso no topo, o dia cobriria os registros com letra grande.
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.conteudo}
          ListHeaderComponent={
            <View style={estilos.topo}>
              {titulo}
              <Filtros filtro={filtro} aoFiltrar={filtrar} aoLimpar={limpar} />
              {naoLeu && (
                <Cartao>
                  <MensagemDeErro texto={textos.naoLeu} />
                  <Botao
                    tipo="secundario"
                    rotulo={textos.tentarDeNovo}
                    aoTocar={() => void ler()}
                  />
                </Cartao>
              )}
              {lido && <Resultado quantos={lido.registros.length} filtro={lido.filtro} />}
            </View>
          }
        />
      )}
    />
  )
}

type PropsDoItem = { registro: Registro; aoAbrir: (id: string) => void }

const Item = memo(function Item({ registro, aoAbrir }: PropsDoItem) {
  return (
    <View style={estilos.item}>
      <Cartao>
        <LinhaDoRegistro registro={registro} aoTocar={() => aoAbrir(registro.id)} />
      </Cartao>
    </View>
  )
})

/** Quantos registros o filtro achou, ou o que fazer quando não há nenhum. */
function Resultado({ quantos, filtro }: { quantos: number; filtro: Filtro }) {
  const router = useRouter()
  const { diario: textos, registro } = useTextos()
  const { aguardando } = filtro
  const tipo = filtro.tipo && registro.tipos[filtro.tipo].titulo
  const filtrado = tipo !== null || aguardando
  // Só conversas aguardam resposta: com esse tipo, o que falta são pendências, e não outro tipo.
  const soPendencias = aguardando && (filtro.tipo === null || filtro.tipo === 'conversa')
  const vazio =
    textos.vazio[
      soPendencias ? 'aguardando' : aguardando ? 'juntos' : filtro.tipo ? 'tipo' : 'diario'
    ]
  const mensagem =
    quantos === 0 ? vazio.titulo(tipo) : textos.encontrados(quantos, tipo, aguardando)
  // Quem usa leitor de tela sabe o que o filtro fez sem percorrer a lista.
  useAnuncioNoIOS(filtrado ? mensagem : undefined)

  if (quantos > 0) {
    return (
      <View accessibilityLiveRegion="polite">
        {filtrado && (
          <Texto variante="apoio" cor="textoSecundario">
            {mensagem}
          </Texto>
        )}
      </View>
    )
  }

  return (
    <Cartao>
      <View accessibilityLiveRegion="polite">
        <Texto variante="secao" cabecalho>
          {mensagem}
        </Texto>
      </View>
      <Texto>{vazio.descricao}</Texto>
      {!filtrado && (
        <Botao rotulo={textos.comecar} aoTocar={() => router.navigate('/novo-registro')} />
      )}
    </Cartao>
  )
}

// Sem `gap` no conteúdo: a lista calcula a posição de cada item pela altura dele.
const estilos = StyleSheet.create({
  conteudo: { padding: ESPACO.g },
  topo: { gap: ESPACO.g },
  dia: { paddingTop: ESPACO.g, paddingBottom: ESPACO.p },
  item: { paddingBottom: ESPACO.p },
})
