import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { AvisoComDesfazer } from '@/design-system/AvisoComDesfazer'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { ESPACO } from '@/design-system/tokens'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Aviso = { mensagem: string; desfazer: () => Promise<void> }

/** Faz a ação e mostra o aviso, ou diz que não deu para guardar. */
export type Tentar = (acao: () => Promise<void>, aviso?: Aviso) => Promise<void>

/** O rodapé do plano, um só para todas as seções: elas agem por `attempt`. */
export function useAvisosDoPlano() {
  const { plan: plano, navegacao } = useTextos()
  const [atual, setAtual] = useState<{ vez: number; aviso: Aviso | 'falhou' | null }>({
    vez: 0,
    aviso: null,
  })
  const { vez, aviso } = atual

  const mostrar = (novo: Aviso | 'falhou' | null) =>
    setAtual((anterior) => ({ vez: anterior.vez + 1, aviso: novo }))

  const tentar: Tentar = async (acao, seDerCerto) => {
    try {
      await acao()
      mostrar(seDerCerto ?? null)
    } catch {
      mostrar('falhou')
    }
  }

  /** Tira o aviso de falha, que deixa de valer quando algo é guardado. Um Desfazer continua. */
  const limparFalha = () =>
    setAtual((anterior) => (anterior.aviso === 'falhou' ? { ...anterior, aviso: null } : anterior))

  // A `key` faz o leitor de tela anunciar de novo quando a mensagem se repete.
  const rodape = aviso && (
    <View key={vez} style={estilos.rodape}>
      {aviso === 'falhou' ? (
        <MensagemDeErro texto={plano.naoGuardou} />
      ) : (
        <AvisoComDesfazer
          mensagem={aviso.mensagem}
          textoDesfazer={plano.desfazer}
          aoDesfazer={() => void tentar(aviso.desfazer)}
          textoFechar={navegacao.fechar}
          aoFechar={() => mostrar(null)}
        />
      )}
    </View>
  )

  return { tentar, limparFalha, rodape }
}

const estilos = StyleSheet.create({
  rodape: { paddingHorizontal: ESPACO.g, paddingVertical: ESPACO.p },
})
