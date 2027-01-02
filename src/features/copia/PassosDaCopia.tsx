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
  const { backup: textos, dates: datas } = useTextos()
  const { restore: trazer, failures: falhas } = textos
  const [etapa, setEtapa] = useState<Etapa>({ tipo: 'arquivo' })
  const [senha, setSenha] = useState('')
  const [visivel, setVisivel] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<BackupFailure | 'load-failed' | 'replace-failed' | null>(null)
  useIosAnnouncement(etapa.tipo === 'conferir' ? trazer.check : undefined)

  async function tentar(semMotivo: 'load-failed' | 'replace-failed', acao: () => Promise<void>) {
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
    tentar('load-failed', async () => {
      const arquivo = await escolherArquivo()
      if (!arquivo) return
      // Avisa já que o arquivo não serve, antes de pedir a senha.
      parseHeader(arquivo)
      setSenha('')
      setEtapa({ tipo: 'senha', arquivo })
    })

  const abrir = (arquivo: Uint8Array) =>
    tentar('load-failed', async () => {
      const diario = await openBackup(arquivo, senha, openMemory)
      setEtapa({ tipo: 'conferir', diario, atual: await lerAtual() })
      setSenha('')
    })

  const trocar = (diario: CheckedDiary) => tentar('replace-failed', () => aoTrocar(diario))

  function confirmarTroca(diario: CheckedDiary, sai: DiarySummary | 'nao-abre') {
    Alert.alert(
      trazer.confirm.title,
      sai === 'nao-abre' ? trazer.confirm.unopenable : trazer.confirm.message(sai.nickname),
      [
        { text: sai === 'nao-abre' ? trazer.keepCurrent : trazer.keep, style: 'cancel' },
        {
          text: trazer.confirm.replace,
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
        <AppText>{trazer.description}</AppText>
        {mensagemDeErro}
        <Button
          label={trazer.select}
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
          label={trazer.password}
          value={senha}
          onChange={(valor) => {
            setSenha(valor)
            setErro(null)
          }}
          visivel={visivel}
          help={trazer.passwordHelp}
        />
        <Button
          variant="text"
          label={visivel ? textos.hidePassword : textos.showPassword}
          onPress={() => setVisivel(!visivel)}
        />
        {mensagemDeErro}
        <Button
          label={ocupado ? trazer.opening : trazer.open}
          busy={ocupado}
          disabled={senha === ''}
          onPress={() => void abrir(etapa.arquivo)}
        />
        <Button
          variant="secondary"
          label={trazer.selectAnother}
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
            {trazer.check}
          </AppText>
        </View>
        <AppText>
          {trazer.madeOn(datas.long(dateOf(new Date(diario.createdAt)), dateOf(new Date())))}
        </AppText>
        <AppText>{trazer.summary(diario.summary)}</AppText>
      </Card>
      {atual && (
        <Card>
          <AppText variant="section" header>
            {trazer.onThisDevice}
          </AppText>
          <AppText>{atual === 'nao-abre' ? trazer.wontOpen : trazer.summary(atual)}</AppText>
          <AppText>{atual === 'nao-abre' ? trazer.leavesUnopened : trazer.leaves}</AppText>
        </Card>
      )}
      {mensagemDeErro}
      <Button
        variant={atual ? 'danger' : 'primary'}
        label={ocupado ? trazer.replacing : atual ? trazer.replace : trazer.restore}
        busy={ocupado}
        onPress={() => (atual ? confirmarTroca(diario, atual) : void trocar(diario))}
      />
      <Button
        variant="secondary"
        label={atual && atual !== 'nao-abre' ? trazer.keep : trazer.selectAnother}
        disabled={ocupado}
        onPress={recomecar}
      />
    </View>
  )
}
