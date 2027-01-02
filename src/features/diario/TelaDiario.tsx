import { useRouter } from 'expo-router'
import { memo, useCallback } from 'react'
import { SectionList, StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import type { Entry } from '@/domain/entry'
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
              <AppText variant="label" color="textSecondary" header>
                {textos.dia(datas.porExtenso(dia, lido!.hoje))}
              </AppText>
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
                <Card>
                  <ErrorMessage text={textos.naoLeu} />
                  <Button
                    variant="secondary"
                    label={textos.tentarDeNovo}
                    onPress={() => void ler()}
                  />
                </Card>
              )}
              {lido && <Resultado quantos={lido.registros.length} filtro={lido.filtro} />}
            </View>
          }
        />
      )}
    />
  )
}

type PropsDoItem = { registro: Entry; aoAbrir: (id: string) => void }

const Item = memo(function Item({ registro, aoAbrir }: PropsDoItem) {
  return (
    <View style={estilos.item}>
      <Card>
        <LinhaDoRegistro registro={registro} aoTocar={() => aoAbrir(registro.id)} />
      </Card>
    </View>
  )
})

/** Quantos registros o filtro achou, ou o que fazer quando não há nenhum. */
function Resultado({ quantos, filtro }: { quantos: number; filtro: Filtro }) {
  const router = useRouter()
  const { diario: textos, entry: registro } = useTextos()
  const { aguardando } = filtro
  const tipo = filtro.tipo && registro.types[filtro.tipo].title
  const filtrado = tipo !== null || aguardando
  // Só conversas aguardam resposta: com esse tipo, o que falta são pendências, e não outro tipo.
  const soPendencias = aguardando && (filtro.tipo === null || filtro.tipo === 'chat')
  const vazio =
    textos.vazio[
      soPendencias ? 'aguardando' : aguardando ? 'juntos' : filtro.tipo ? 'tipo' : 'diario'
    ]
  const mensagem =
    quantos === 0 ? vazio.titulo(tipo) : textos.encontrados(quantos, tipo, aguardando)
  // Quem usa leitor de tela sabe o que o filtro fez sem percorrer a lista.
  useIosAnnouncement(filtrado ? mensagem : undefined)

  if (quantos > 0) {
    return (
      <View accessibilityLiveRegion="polite">
        {filtrado && (
          <AppText variant="caption" color="textSecondary">
            {mensagem}
          </AppText>
        )}
      </View>
    )
  }

  return (
    <Card>
      <View accessibilityLiveRegion="polite">
        <AppText variant="section" header>
          {mensagem}
        </AppText>
      </View>
      <AppText>{vazio.descricao}</AppText>
      {!filtrado && (
        <Button label={textos.comecar} onPress={() => router.navigate('/novo-registro')} />
      )}
    </Card>
  )
}

// Sem `gap` no conteúdo: a lista calcula a posição de cada item pela altura dele.
const estilos = StyleSheet.create({
  conteudo: { padding: SPACE.l },
  topo: { gap: SPACE.l },
  dia: { paddingTop: SPACE.l, paddingBottom: SPACE.s },
  item: { paddingBottom: SPACE.s },
})
