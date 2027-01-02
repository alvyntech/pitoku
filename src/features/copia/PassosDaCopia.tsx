import FileDown from 'lucide-react-native/icons/file-down'
import { useState } from 'react'
import { Alert, View } from 'react-native'

import { abrirCopia } from '@/data/backup/backup'
import type { DiarioConferido } from '@/data/backup/diary'
import { lerCabecalho } from '@/data/backup/format'
import { abrirMemoria } from '@/data/backup/memory'
import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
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
  | { tipo: 'conferir'; diario: DiarioConferido; atual: DiarioAtual }

type Props = {
  lerAtual: () => Promise<DiarioAtual>
  /** Põe a cópia no lugar do que está no aparelho. Se rejeitar, nada mudou. */
  aoTrocar: (diario: DiarioConferido) => Promise<void>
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
  useAnuncioNoIOS(etapa.tipo === 'conferir' ? trazer.conferir : undefined)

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
      lerCabecalho(arquivo)
      setSenha('')
      setEtapa({ tipo: 'senha', arquivo })
    })

  const abrir = (arquivo: Uint8Array) =>
    tentar('nao-leu', async () => {
      const diario = await abrirCopia(arquivo, senha, abrirMemoria)
      setEtapa({ tipo: 'conferir', diario, atual: await lerAtual() })
      setSenha('')
    })

  const trocar = (diario: DiarioConferido) => tentar('nao-trocou', () => aoTrocar(diario))

  function confirmarTroca(diario: DiarioConferido, sai: DiarySummary | 'nao-abre') {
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

  const mensagemDeErro = erro && <MensagemDeErro texto={falhas[erro]} />

  if (etapa.tipo === 'arquivo') {
    return (
      <View style={{ gap: ESPACO.g }}>
        <Texto>{trazer.descricao}</Texto>
        {mensagemDeErro}
        <Botao
          rotulo={trazer.escolher}
          icone={FileDown}
          ocupado={ocupado}
          aoTocar={() => void escolher()}
        />
      </View>
    )
  }

  if (etapa.tipo === 'senha') {
    return (
      <View style={{ gap: ESPACO.g }}>
        <CampoDeSenha
          rotulo={trazer.senha}
          valor={senha}
          aoMudar={(valor) => {
            setSenha(valor)
            setErro(null)
          }}
          visivel={visivel}
          ajuda={trazer.ajudaDaSenha}
        />
        <Botao
          tipo="texto"
          rotulo={visivel ? textos.esconderSenha : textos.mostrarSenha}
          aoTocar={() => setVisivel(!visivel)}
        />
        {mensagemDeErro}
        <Botao
          rotulo={ocupado ? trazer.abrindo : trazer.abrir}
          ocupado={ocupado}
          desativado={senha === ''}
          aoTocar={() => void abrir(etapa.arquivo)}
        />
        <Botao
          tipo="secundario"
          rotulo={trazer.escolherOutro}
          desativado={ocupado}
          aoTocar={recomecar}
        />
      </View>
    )
  }

  const { diario, atual } = etapa
  return (
    <View style={{ gap: ESPACO.g }}>
      <Cartao>
        <View accessibilityLiveRegion="polite">
          <Texto variante="secao" cabecalho>
            {trazer.conferir}
          </Texto>
        </View>
        <Texto>
          {trazer.feitaEm(datas.porExtenso(dateOf(new Date(diario.criadaEm)), dateOf(new Date())))}
        </Texto>
        <Texto>{trazer.resumo(diario.resumo)}</Texto>
      </Cartao>
      {atual && (
        <Cartao>
          <Texto variante="secao" cabecalho>
            {trazer.nesteAparelho}
          </Texto>
          <Texto>{atual === 'nao-abre' ? trazer.naoAbre : trazer.resumo(atual)}</Texto>
          <Texto>{atual === 'nao-abre' ? trazer.vaiSairSemAbrir : trazer.vaiSair}</Texto>
        </Cartao>
      )}
      {mensagemDeErro}
      <Botao
        tipo={atual ? 'perigo' : 'primario'}
        rotulo={ocupado ? trazer.trocando : atual ? trazer.trocar : trazer.restaurar}
        ocupado={ocupado}
        aoTocar={() => (atual ? confirmarTroca(diario, atual) : void trocar(diario))}
      />
      <Botao
        tipo="secundario"
        rotulo={atual && atual !== 'nao-abre' ? trazer.manter : trazer.escolherOutro}
        desativado={ocupado}
        aoTocar={recomecar}
      />
    </View>
  )
}
