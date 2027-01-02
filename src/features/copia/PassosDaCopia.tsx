import FileDown from 'lucide-react-native/icons/file-down'
import { useState } from 'react'
import { Alert, View } from 'react-native'

import { openBackup } from '@/data/backup/backup'
import type { CheckedDiary } from '@/data/backup/diary'
import { parseHeader } from '@/data/backup/format'
import { openMemory } from '@/data/backup/memory'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { InvalidBackupError, type BackupFailure, type DiarySummary } from '@/domain/backup'
import { dateOf } from '@/domain/date'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { escolherArquivo } from './arquivos'
import { CampoDeSenha } from './CampoDeSenha'

/** O que está no aparelho. Nulo se ainda não há diário, e `wont-open` se há um que o app não consegue ler. */
type DiarioAtual = DiarySummary | 'nao-abre' | null

type Etapa =
  | { tipo: 'arquivo' }
  | { tipo: 'senha'; arquivo: Uint8Array }
  | { tipo: 'conferir'; diario: CheckedDiary; atual: DiarioAtual }

type Props = {
  lerAtual: () => Promise<DiarioAtual>
  /** Põe a cópia no lugar do que está no aparelho. Se rejeitar, nada mudou. */
  aoTrocar: (diario: CheckedDiary) => Promise<void>
}

/**
 * Traz uma cópia em três passos: escolher o arquivo, escrever a senha e conferir. O diário deste aparelho
 * só muda no último toque. Não usa o banco, porque a tela de falha também mostra estes passos.
 */
export function PassosDaCopia({ lerAtual, aoTrocar }: Props) {
  const { copia: textos, datas } = useTextos()
  const { trazer, falhas } = textos
  const [etapa, setEtapa] = useState<Etapa>({ tipo: 'arquivo' })
  const [senha, setSenha] = useState('')
  const [visivel, setVisivel] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<BackupFailure | 'nao-leu' | 'nao-trocou' | null>(null)
  useIosAnnouncement(etapa.tipo === 'conferir' ? trazer.conferir : undefined)

  async function tentar(semMotivo: 'nao-leu' | 'nao-trocou', acao: () => Promise<void>) {
    setErro(null)
    setOcupado(true)
    try {
      await acao()
    } catch (motivo) {
      setErro(motivo instanceof InvalidBackupError ? motivo.failure : semMotivo)
    }
    setOcupado(false)
  }

  const escolher = () =>
    tentar('nao-leu', async () => {
      const arquivo = await escolherArquivo()
      if (!arquivo) return
      // Avisa já que o arquivo não serve, antes de pedir a senha.
      parseHeader(arquivo)
      setSenha('')
      setEtapa({ tipo: 'senha', arquivo })
    })

  const abrir = (arquivo: Uint8Array) =>
    tentar('nao-leu', async () => {
      const diario = await openBackup(arquivo, senha, openMemory)
      setEtapa({ tipo: 'conferir', diario, atual: await lerAtual() })
      setSenha('')
    })

  const trocar = (diario: CheckedDiary) => tentar('nao-trocou', () => aoTrocar(diario))

  function confirmarTroca(diario: CheckedDiary, sai: DiarySummary | 'nao-abre') {
    Alert.alert(
      trazer.confirmar.titulo,
      sai === 'nao-abre' ? trazer.confirmar.semAbrir : trazer.confirmar.mensagem(sai.nickname),
      [
        { text: sai === 'nao-abre' ? trazer.naoTrocar : trazer.manter, style: 'cancel' },
        {
          text: trazer.confirmar.trocar,
          style: 'destructive',
          onPress: () => void trocar(diario),
        },
      ],
      { cancelable: true },
    )
  }

  const recomecar = () => {
    setErro(null)
    setSenha('')
    setEtapa({ tipo: 'arquivo' })
  }

  const mensagemDeErro = erro && <ErrorMessage text={falhas[erro]} />

  if (etapa.tipo === 'arquivo') {
    return (
      <View style={{ gap: SPACE.l }}>
        <AppText>{trazer.descricao}</AppText>
        {mensagemDeErro}
        <Button
          label={trazer.escolher}
          icon={FileDown}
          busy={ocupado}
          onPress={() => void escolher()}
        />
      </View>
    )
  }

  if (etapa.tipo === 'senha') {
    return (
      <View style={{ gap: SPACE.l }}>
        <CampoDeSenha
          label={trazer.senha}
          value={senha}
          onChange={(valor) => {
            setSenha(valor)
            setErro(null)
          }}
          visivel={visivel}
          help={trazer.ajudaDaSenha}
        />
        <Button
          variant="text"
          label={visivel ? textos.esconderSenha : textos.mostrarSenha}
          onPress={() => setVisivel(!visivel)}
        />
        {mensagemDeErro}
        <Button
          label={ocupado ? trazer.abrindo : trazer.abrir}
          busy={ocupado}
          disabled={senha === ''}
          onPress={() => void abrir(etapa.arquivo)}
        />
        <Button
          variant="secondary"
          label={trazer.escolherOutro}
          disabled={ocupado}
          onPress={recomecar}
        />
      </View>
    )
  }

  const { diario, atual } = etapa
  return (
    <View style={{ gap: SPACE.l }}>
      <Card>
        <View accessibilityLiveRegion="polite">
          <AppText variant="section" header>
            {trazer.conferir}
          </AppText>
        </View>
        <AppText>
          {trazer.feitaEm(datas.porExtenso(dateOf(new Date(diario.createdAt)), dateOf(new Date())))}
        </AppText>
        <AppText>{trazer.resumo(diario.summary)}</AppText>
      </Card>
      {atual && (
        <Card>
          <AppText variant="section" header>
            {trazer.nesteAparelho}
          </AppText>
          <AppText>{atual === 'nao-abre' ? trazer.naoAbre : trazer.resumo(atual)}</AppText>
          <AppText>{atual === 'nao-abre' ? trazer.vaiSairSemAbrir : trazer.vaiSair}</AppText>
        </Card>
      )}
      {mensagemDeErro}
      <Button
        variant={atual ? 'danger' : 'primary'}
        label={ocupado ? trazer.trocando : atual ? trazer.trocar : trazer.restaurar}
        busy={ocupado}
        onPress={() => (atual ? confirmarTroca(diario, atual) : void trocar(diario))}
      />
      <Button
        variant="secondary"
        label={atual && atual !== 'nao-abre' ? trazer.manter : trazer.escolherOutro}
        disabled={ocupado}
        onPress={recomecar}
      />
    </View>
  )
}
