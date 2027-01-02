import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { canStartOver, type OpenFailure } from '@/data/database/opening'
import type { CheckedDiary } from '@/data/backup/diary'
import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { PassosDaCopia } from '@/features/copia/PassosDaCopia'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { ComecarDeNovo } from './ComecarDeNovo'

interface Props {
  falha: OpenFailure
  /** O diário de antes já foi apagado, a pedido da família. O que não abriu foi o novo. */
  depoisDeApagar?: boolean
  /** Uma cópia já conferida, que entra assim que o diário novo abrir. */
  temCopiaEmEspera?: boolean
  tentando: boolean
  aoTentarDeNovo: () => void
  /**
   * Apaga o diário que não abre e começa outro, com a cópia ou vazio. Só é chamada depois das duas
   * confirmações. Se rejeitar, nada foi apagado.
   */
  aoRecomecar: (copia: CheckedDiary | null) => Promise<void>
}

export function TelaBancoIndisponivel({
  falha,
  depoisDeApagar = false,
  temCopiaEmEspera = false,
  tentando,
  aoTentarDeNovo,
  aoRecomecar,
}: Props) {
  const cores = useColors()
  const { database: banco, navigation: navegacao } = useTextos()
  const [folha, setFolha] = useState<'copia' | 'recomecar' | null>(null)
  const [recomecando, setRecomecando] = useState(false)
  const { title: titulo, paragraphs: paragrafos } = (
    depoisDeApagar ? banco.failuresAfterErase : banco.failures
  )[falha]
  // Se tudo já foi apagado, não há o que trocar: falta só o diário novo abrir.
  const temSaida = canStartOver(falha) && !depoisDeApagar

  // Fechada no meio, a folha levaria junto a mensagem de que não deu certo.
  const fechar = () => {
    if (!recomecando) setFolha(null)
  }

  async function recomecar(copia: CheckedDiary | null) {
    setRecomecando(true)
    try {
      await aoRecomecar(copia)
    } finally {
      setRecomecando(false)
    }
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.background }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <AppText variant="title" header>
          {titulo}
        </AppText>
        {paragrafos.map((paragrafo) => (
          <AppText key={paragrafo} color="textSecondary">
            {paragrafo}
          </AppText>
        ))}
        {temCopiaEmEspera && <AppText>{banco.pendingBackup}</AppText>}
        <Button
          label={tentando ? banco.retrying : banco.retry}
          busy={tentando}
          onPress={aoTentarDeNovo}
        />
        {temSaida && (
          <>
            <AppText variant="section" header>
              {banco.ifItWontOpen}
            </AppText>
            <AppText color="textSecondary">{banco.waysOut}</AppText>
            <Button
              variant="secondary"
              label={banco.restoreBackup}
              disabled={tentando}
              onPress={() => setFolha('copia')}
            />
            <Button
              variant="secondary"
              label={banco.startOver.title}
              disabled={tentando}
              onPress={() => setFolha('recomecar')}
            />
          </>
        )}
      </ScrollView>
      {/* Folhas, porque aqui não há rotas: elas só existem com o diário aberto. */}
      <Sheet
        visible={temSaida && folha === 'copia'}
        title={banco.restoreBackup}
        closeText={navegacao.close}
        onClose={fechar}
      >
        <PassosDaCopia lerAtual={async () => 'nao-abre'} aoTrocar={recomecar} />
      </Sheet>
      <Sheet
        visible={temSaida && folha === 'recomecar'}
        title={banco.startOver.title}
        closeText={navegacao.close}
        onClose={fechar}
      >
        <ComecarDeNovo aoConfirmar={() => recomecar(null)} />
      </Sheet>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: SPACE.xl, gap: SPACE.m },
})
