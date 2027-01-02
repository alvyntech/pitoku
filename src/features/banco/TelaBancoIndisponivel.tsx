import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { podeRecomecar, type FalhaAoAbrir } from '@/data/database/opening'
import type { DiarioConferido } from '@/data/backup/diary'
import { Botao } from '@/design-system/Botao'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { PassosDaCopia } from '@/features/copia/PassosDaCopia'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { ComecarDeNovo } from './ComecarDeNovo'

interface Props {
  falha: FalhaAoAbrir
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
  aoRecomecar: (copia: DiarioConferido | null) => Promise<void>
}

export function TelaBancoIndisponivel({
  falha,
  depoisDeApagar = false,
  temCopiaEmEspera = false,
  tentando,
  aoTentarDeNovo,
  aoRecomecar,
}: Props) {
  const cores = useCores()
  const { banco, navegacao } = useTextos()
  const [folha, setFolha] = useState<'copia' | 'recomecar' | null>(null)
  const [recomecando, setRecomecando] = useState(false)
  const { titulo, paragrafos } = (depoisDeApagar ? banco.falhasDepoisDeApagar : banco.falhas)[falha]
  // Se tudo já foi apagado, não há o que trocar: falta só o diário novo abrir.
  const temSaida = podeRecomecar(falha) && !depoisDeApagar

  // Fechada no meio, a folha levaria junto a mensagem de que não deu certo.
  const fechar = () => {
    if (!recomecando) setFolha(null)
  }

  async function recomecar(copia: DiarioConferido | null) {
    setRecomecando(true)
    try {
      await aoRecomecar(copia)
    } finally {
      setRecomecando(false)
    }
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Texto variante="titulo" cabecalho>
          {titulo}
        </Texto>
        {paragrafos.map((paragrafo) => (
          <Texto key={paragrafo} cor="textoSecundario">
            {paragrafo}
          </Texto>
        ))}
        {temCopiaEmEspera && <Texto>{banco.copiaEmEspera}</Texto>}
        <Botao
          rotulo={tentando ? banco.tentando : banco.tentarDeNovo}
          ocupado={tentando}
          aoTocar={aoTentarDeNovo}
        />
        {temSaida && (
          <>
            <Texto variante="secao" cabecalho>
              {banco.seNaoAbrir}
            </Texto>
            <Texto cor="textoSecundario">{banco.saidas}</Texto>
            <Botao
              tipo="secundario"
              rotulo={banco.trazerCopia}
              desativado={tentando}
              aoTocar={() => setFolha('copia')}
            />
            <Botao
              tipo="secundario"
              rotulo={banco.recomecar.titulo}
              desativado={tentando}
              aoTocar={() => setFolha('recomecar')}
            />
          </>
        )}
      </ScrollView>
      {/* Folhas, porque aqui não há rotas: elas só existem com o diário aberto. */}
      <FolhaInferior
        visivel={temSaida && folha === 'copia'}
        titulo={banco.trazerCopia}
        textoFechar={navegacao.fechar}
        aoFechar={fechar}
      >
        <PassosDaCopia lerAtual={async () => 'nao-abre'} aoTrocar={recomecar} />
      </FolhaInferior>
      <FolhaInferior
        visivel={temSaida && folha === 'recomecar'}
        titulo={banco.recomecar.titulo}
        textoFechar={navegacao.fechar}
        aoFechar={fechar}
      >
        <ComecarDeNovo aoConfirmar={() => recomecar(null)} />
      </FolhaInferior>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: ESPACO.gg, gap: ESPACO.m },
})
