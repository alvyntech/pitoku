import FolderDown from 'lucide-react-native/icons/folder-down'
import KeyRound from 'lucide-react-native/icons/key-round'
import Share from 'lucide-react-native/icons/share-2'
import Smartphone from 'lucide-react-native/icons/smartphone'
import { useState } from 'react'
import { Platform, View } from 'react-native'

import { createBackup } from '@/data/backup/backup'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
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
  useIosAnnouncement(mensagem)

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
        <Card>
          <View accessibilityLiveRegion="polite">
            <AppText variant="section">{mensagem}</AppText>
          </View>
          {!salva && <AppText>{guardar.ondeGuardar}</AppText>}
          <AppText variant="caption" color="textSecondary">
            {copia.nome}
          </AppText>
          {situacao === 'nao-entregou' && <ErrorMessage text={guardar.naoEntregou} />}
          {/* No Android, a folha de compartilhamento pode não ter onde salvar sem internet. */}
          {Platform.OS === 'android' && (
            <Button
              label={guardar.salvarEmPasta}
              icon={FolderDown}
              busy={entregando}
              onPress={() =>
                void entregar(async () => {
                  if (await salvarEmPasta(copia.bytes, copia.nome)) setSalva(true)
                })
              }
            />
          )}
          <Button
            variant={Platform.OS === 'android' ? 'secondary' : 'primary'}
            label={Platform.OS === 'android' ? guardar.compartilhar : guardar.compartilharOuSalvar}
            icon={Share}
            busy={entregando}
            onPress={() => void entregar(() => compartilhar(copia.bytes, copia.nome))}
          />
        </Card>
      </TelaEmpilhada>
    )
  }

  const criando = situacao === 'criando'
  return (
    <TelaEmpilhada titulo={guardar.titulo}>
      <AppText>{guardar.descricao}</AppText>
      <Card>
        <Aviso icone={KeyRound} texto={guardar.semRecuperacao} />
        <Aviso icone={Smartphone} texto={guardar.foraDoAparelho} />
      </Card>

      <CampoDeSenha
        label={guardar.senha}
        value={senha}
        onChange={(valor) => {
          setSenha(valor)
          setProblema(null)
        }}
        visivel={visivel}
        help={guardar.ajudaDaSenha}
        error={problema === 'short' ? guardar.senhaCurta : undefined}
      />
      <CampoDeSenha
        label={guardar.repetir}
        value={repetida}
        onChange={(valor) => {
          setRepetida(valor)
          setProblema(null)
        }}
        visivel={visivel}
        error={problema === 'mismatch' ? guardar.senhaDiferente : undefined}
      />
      <Button
        variant="text"
        label={visivel ? textos.esconderSenha : textos.mostrarSenha}
        onPress={() => setVisivel(!visivel)}
      />

      {situacao === 'nao-criou' && <ErrorMessage text={guardar.naoCriou} />}
      <Button
        label={criando ? guardar.criando : guardar.criar}
        busy={criando}
        onPress={() => void criar()}
      />
    </TelaEmpilhada>
  )
}
