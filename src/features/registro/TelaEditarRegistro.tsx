import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { dateOf } from '@/domain/date'
import { editFromEntry, editChanged } from '@/domain/entry-edit'
import type { EntryType } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'
import { CampoDaResposta } from './CampoDaResposta'
import { EscolhaDoTipo } from './EscolhaDoTipo'
import { FormularioDoRegistro } from './FormularioDoRegistro'
import { useEdicao } from './useEdicao'

/** O mesmo formulário de um registro novo, já preenchido. Guardar mantém a versão anterior. */
export function TelaEditarRegistro() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { entry: textos, diario } = useTextos()
  const [hoje] = useState(() => dateOf(new Date()))
  const [trocando, setTrocando] = useState(false)
  const { estado, naoLeu, problema, guardando, ...acoes } = useEdicao(id)
  const aberto = estado?.original ? estado : null
  const liberarSaida = useConfirmarSaida(
    aberto !== null && editChanged(editFromEntry(aberto.original), aberto.edicao),
  )

  const escolher = (tipo: EntryType) => {
    acoes.mudar({ type: tipo })
    setTrocando(false)
  }

  async function guardar() {
    const resultado = await acoes.guardar()
    if (!resultado) return
    liberarSaida()
    // O registro confirma que mudou. Sem mudança, não há o que confirmar.
    const editado = resultado === 'mudou' ? 'sim' : undefined
    router.dismissTo({ pathname: '/registro/[id]', params: { id, editado } })
  }

  return (
    <TelaEmpilhada modal titulo={textos.editar.titulo}>
      {naoLeu && (
        <>
          <ErrorMessage text={textos.editar.naoLeu} />
          <Button variant="secondary" label={textos.tentarDeNovo} onPress={acoes.lerDeNovo} />
        </>
      )}
      {estado?.original === null && <AppText>{diario.registro.ausente}</AppText>}
      {aberto && trocando && <EscolhaDoTipo pergunta={textos.editar.tipo} aoEscolher={escolher} />}
      {aberto && !trocando && (
        <FormularioDoRegistro
          rascunho={aberto.edicao}
          hoje={hoje}
          problema={problema}
          guardando={guardando}
          textoGuardar={textos.editar.guardar}
          resposta={<CampoDaResposta edicao={aberto.edicao} hoje={hoje} aoMudar={acoes.mudar} />}
          aoMudar={acoes.mudar}
          aoTrocarTipo={() => setTrocando(true)}
          aoGuardar={() => void guardar()}
        />
      )}
    </TelaEmpilhada>
  )
}
