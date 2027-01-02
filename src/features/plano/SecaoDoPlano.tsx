import Archive from 'lucide-react-native/icons/archive'
import ArchiveRestore from 'lucide-react-native/icons/archive-restore'
import Pencil from 'lucide-react-native/icons/pencil'
import Plus from 'lucide-react-native/icons/plus'
import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { Tentar } from './useAvisosDoPlano'

/** O que cada seção recebe da tela. */
export type AvisosDaSecao = {
  tentar: Tentar
  /** Chamado quando a folha guarda: ela mostra a própria falha e não passa por `attempt`. */
  limparFalha: () => void
}

type Textos = {
  title: string
  introduction: string
  loadFailed: string
  retry: string
  retryA11yLabel: string
  add: string
  edit: string
  editA11yLabel: (item: string) => string
  archive: string
  archiveA11yLabel: (item: string) => string
  archiveHint: string
  archiveNotice: string
  showArchived: (n: number) => string
  hideArchived: string
  unarchive: string
  unarchiveA11yLabel: (item: string) => string
}

type Props<Item, Dados> = AvisosDaSecao & {
  textos: Textos
  lista: {
    /** Nulo enquanto lê. */
    itens: Item[] | 'failure' | null
    lerDeNovo: () => void
    criar: (dados: Dados) => Promise<void>
    editar: (id: string, dados: Dados) => Promise<void>
    arquivar: (id: string, arquivado?: boolean) => Promise<void>
  }
  estaArquivado: (item: Item) => boolean
  /** O que o cartão mostra além da frase. */
  detalhe?: (item: Item) => ReactNode
  /** A folha de criar, ou de editar quando vem um item. */
  folha: (props: {
    item?: Item
    aoGuardar: (dados: Dados) => Promise<void>
    aoFechar: () => void
  }) => ReactNode
}

/** Uma lista do plano, com criar, editar, arquivar e devolver. Serve às metas e aos apoios. */
export function SecaoDoPlano<Item extends { id: string; text: string }, Dados>({
  textos,
  lista,
  estaArquivado,
  detalhe,
  folha,
  tentar,
  limparFalha,
}: Props<Item, Dados>) {
  const { itens, lerDeNovo, criar, editar, arquivar } = lista
  const [aberta, setAberta] = useState<Item | 'nova' | null>(null)
  const [verArquivados, setVerArquivados] = useState(false)

  if (itens === null) return null

  if (itens === 'failure') {
    return (
      <View style={estilos.secao}>
        <AppText variant="section" header>
          {textos.title}
        </AppText>
        <ErrorMessage text={textos.loadFailed} />
        <Button
          variant="secondary"
          label={textos.retry}
          a11yLabel={textos.retryA11yLabel}
          onPress={lerDeNovo}
        />
      </View>
    )
  }

  const ativos = itens.filter((item) => !estaArquivado(item))
  const arquivados = itens.filter(estaArquivado)

  const cartao = (item: Item, acoes: ReactNode) => (
    <Card key={item.id}>
      <AppText variant="label">{item.text}</AppText>
      {detalhe?.(item)}
      <View style={estilos.acoes}>{acoes}</View>
    </Card>
  )

  return (
    <View style={estilos.secao}>
      <AppText variant="section" header>
        {textos.title}
      </AppText>
      <AppText color="textSecondary">{textos.introduction}</AppText>

      {ativos.map((item) =>
        cartao(
          item,
          <>
            <Button
              variant="text"
              icon={Pencil}
              label={textos.edit}
              a11yLabel={textos.editA11yLabel(item.text)}
              onPress={() => setAberta(item)}
            />
            <Button
              variant="text"
              icon={Archive}
              label={textos.archive}
              a11yLabel={textos.archiveA11yLabel(item.text)}
              hint={textos.archiveHint}
              onPress={() =>
                void tentar(() => arquivar(item.id), {
                  mensagem: textos.archiveNotice,
                  desfazer: () => arquivar(item.id, false),
                })
              }
            />
          </>,
        ),
      )}
      <Button
        variant="secondary"
        icon={Plus}
        label={textos.add}
        onPress={() => setAberta('nova')}
      />

      {arquivados.length > 0 && (
        <Button
          variant="text"
          label={verArquivados ? textos.hideArchived : textos.showArchived(arquivados.length)}
          onPress={() => setVerArquivados(!verArquivados)}
        />
      )}
      {verArquivados &&
        arquivados.map((item) =>
          cartao(
            item,
            <Button
              variant="text"
              icon={ArchiveRestore}
              label={textos.unarchive}
              a11yLabel={textos.unarchiveA11yLabel(item.text)}
              onPress={() => void tentar(() => arquivar(item.id, false))}
            />,
          ),
        )}

      {aberta !== null &&
        folha({
          item: aberta === 'nova' ? undefined : aberta,
          aoGuardar: async (dados) => {
            await (aberta === 'nova' ? criar(dados) : editar(aberta.id, dados))
            limparFalha()
          },
          aoFechar: () => setAberta(null),
        })}
    </View>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: SPACE.l },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
