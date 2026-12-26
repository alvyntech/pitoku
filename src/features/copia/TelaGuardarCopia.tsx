import FolderDown from 'lucide-react-native/icons/folder-down'
import KeyRound from 'lucide-react-native/icons/key-round'
import Share from 'lucide-react-native/icons/share-2'
import Smartphone from 'lucide-react-native/icons/smartphone'
import { useState } from 'react'
import { Platform, View } from 'react-native'

import { criarCopia } from '@/data/copia/copia'
import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
import { conferirSenhaNova, nomeDaCopia, type ProblemaDaSenha } from '@/domain/copia'
import { useBanco } from '@/features/banco/PortaDoBanco'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'
import { compartilhar, salvarEmPasta } from './arquivos'
import { Aviso } from './Aviso'
import { CampoDeSenha } from './CampoDeSenha'

type Copia = { bytes: Uint8Array; nome: string }
type Situacao = 'parada' | 'criando' | 'entregando' | 'nao-criou' | 'nao-entregou' | 'salva'

export function TelaGuardarCopia() {
  const banco = useBanco()
  const { copia: textos } = useTextos()
  const { guardar } = textos
  const [senha, setSenha] = useState('')
  const [repetida, setRepetida] = useState('')
  const [visivel, setVisivel] = useState(false)
  const [problema, setProblema] = useState<ProblemaDaSenha | null>(null)
  const [situacao, setSituacao] = useState<Situacao>('parada')
  const [copia, setCopia] = useState<Copia | null>(null)
  useConfirmarSaida(senha !== '' || repetida !== '')
  const mensagem = situacao === 'salva' ? guardar.salva : copia ? guardar.pronta : undefined
  useAnuncioNoIOS(mensagem)

  async function criar() {
    const encontrado = conferirSenhaNova(senha, repetida)
    setProblema(encontrado)
    if (encontrado) return
    setSituacao('criando')
    try {
      const agora = new Date()
      setCopia({ bytes: await criarCopia(banco, senha, agora), nome: nomeDaCopia(agora) })
      setSenha('')
      setRepetida('')
      setSituacao('parada')
    } catch {
      setSituacao('nao-criou')
    }
  }

  async function entregar(acao: () => Promise<Situacao>) {
    setSituacao('entregando')
    try {
      setSituacao(await acao())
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
          <Texto>{guardar.ondeGuardar}</Texto>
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
                void entregar(async () =>
                  (await salvarEmPasta(copia.bytes, copia.nome)) ? 'salva' : 'parada',
                )
              }
            />
          )}
          <Botao
            tipo={Platform.OS === 'android' ? 'secundario' : 'primario'}
            rotulo={Platform.OS === 'android' ? guardar.compartilhar : guardar.compartilharOuSalvar}
            icone={Share}
            ocupado={entregando}
            aoTocar={() =>
              void entregar(async () => {
                await compartilhar(copia.bytes, copia.nome)
                return 'parada'
              })
            }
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
        erro={problema === 'curta' ? guardar.senhaCurta : undefined}
      />
      <CampoDeSenha
        rotulo={guardar.repetir}
        valor={repetida}
        aoMudar={(valor) => {
          setRepetida(valor)
          setProblema(null)
        }}
        visivel={visivel}
        erro={problema === 'diferente' ? guardar.senhaDiferente : undefined}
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
