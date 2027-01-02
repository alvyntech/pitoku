import FolderDown from 'lucide-react-native/icons/folder-down'
import KeyRound from 'lucide-react-native/icons/key-round'
import Share from 'lucide-react-native/icons/share-2'
import Smartphone from 'lucide-react-native/icons/smartphone'
import { useState } from 'react'
import { Platform, View } from 'react-native'

import { createBackup } from '@/data/backup/backup'
import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { MensagemDeErro } from '@/design-system/ErrorMessage'
import { Texto } from '@/design-system/AppText'
import { useAnuncioNoIOS } from '@/design-system/useIosAnnouncement'
import { checkNewPassword, backupFileName, type PasswordProblem } from '@/domain/backup'
import { useBanco } from '@/features/banco/PortaDoBanco'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'
import { compartilhar, salvarEmPasta } from './arquivos'
import { Aviso } from './Aviso'
import { CampoDeSenha } from './CampoDeSenha'

type Copia = { bytes: Uint8Array; nome: string }
type Situacao = 'parada' | 'criando' | 'entregando' | 'nao-criou' | 'nao-entregou'

export function TelaGuardarCopia() {
  const banco = useBanco()
  const { copia: textos } = useTextos()
  const { guardar } = textos
  const [senha, setSenha] = useState('')
  const [repetida, setRepetida] = useState('')
  const [visivel, setVisivel] = useState(false)
  const [problema, setProblema] = useState<PasswordProblem | null>(null)
  const [situacao, setSituacao] = useState<Situacao>('parada')
  const [copia, setCopia] = useState<Copia | null>(null)
  // Compartilhar ou desistir depois não desfaz o que já está na pasta.
  const [salva, setSalva] = useState(false)
  useConfirmarSaida(senha !== '' || repetida !== '')
  const mensagem = salva ? guardar.salva : copia ? guardar.pronta : undefined
  useAnuncioNoIOS(mensagem)

  async function criar() {
    const encontrado = checkNewPassword(senha, repetida)
    setProblema(encontrado)
    if (encontrado) return
    setSituacao('criando')
    try {
      const agora = new Date()
      setCopia({ bytes: await createBackup(banco, senha, agora), nome: backupFileName(agora) })
      setSenha('')
      setRepetida('')
      setSituacao('parada')
    } catch {
      setSituacao('nao-criou')
    }
  }

  async function entregar(acao: () => Promise<void>) {
    setSituacao('entregando')
    try {
      await acao()
      setSituacao('parada')
    } catch {
      setSituacao('nao-entregou')
    }
  }

  if (copia) {
    const entregando = situacao === 'entregando'
    return (
      <TelaEmpilhada titulo={guardar.titulo}>
        <Cartao>
          <View accessibilityLiveRegion="polite">
            <Texto variante="secao">{mensagem}</Texto>
          </View>
          {!salva && <Texto>{guardar.ondeGuardar}</Texto>}
          <Texto variante="apoio" cor="textoSecundario">
            {copia.nome}
          </Texto>
          {situacao === 'nao-entregou' && <MensagemDeErro texto={guardar.naoEntregou} />}
          {/* No Android, a folha de compartilhamento pode não ter onde salvar sem internet. */}
          {Platform.OS === 'android' && (
            <Botao
              rotulo={guardar.salvarEmPasta}
              icone={FolderDown}
              ocupado={entregando}
              aoTocar={() =>
                void entregar(async () => {
                  if (await salvarEmPasta(copia.bytes, copia.nome)) setSalva(true)
                })
              }
            />
          )}
          <Botao
            tipo={Platform.OS === 'android' ? 'secundario' : 'primario'}
            rotulo={Platform.OS === 'android' ? guardar.compartilhar : guardar.compartilharOuSalvar}
            icone={Share}
            ocupado={entregando}
            aoTocar={() => void entregar(() => compartilhar(copia.bytes, copia.nome))}
          />
        </Cartao>
      </TelaEmpilhada>
    )
  }

  const criando = situacao === 'criando'
  return (
    <TelaEmpilhada titulo={guardar.titulo}>
      <Texto>{guardar.descricao}</Texto>
      <Cartao>
        <Aviso icone={KeyRound} texto={guardar.semRecuperacao} />
        <Aviso icone={Smartphone} texto={guardar.foraDoAparelho} />
      </Cartao>

      <CampoDeSenha
        rotulo={guardar.senha}
        valor={senha}
        aoMudar={(valor) => {
          setSenha(valor)
          setProblema(null)
        }}
        visivel={visivel}
        ajuda={guardar.ajudaDaSenha}
        erro={problema === 'short' ? guardar.senhaCurta : undefined}
      />
      <CampoDeSenha
        rotulo={guardar.repetir}
        valor={repetida}
        aoMudar={(valor) => {
          setRepetida(valor)
          setProblema(null)
        }}
        visivel={visivel}
        erro={problema === 'mismatch' ? guardar.senhaDiferente : undefined}
      />
      <Botao
        tipo="texto"
        rotulo={visivel ? textos.esconderSenha : textos.mostrarSenha}
        aoTocar={() => setVisivel(!visivel)}
      />

      {situacao === 'nao-criou' && <MensagemDeErro texto={guardar.naoCriou} />}
      <Botao
        rotulo={criando ? guardar.criando : guardar.criar}
        ocupado={criando}
        aoTocar={() => void criar()}
      />
    </TelaEmpilhada>
  )
}
