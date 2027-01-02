import ClipboardList from 'lucide-react-native/icons/clipboard-list'
import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import Info from 'lucide-react-native/icons/info'
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole'
import { useRef, useState, type ComponentRef } from 'react'
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/design-system/Button'
import { Icon } from '@/design-system/Icon'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import type { ProfileData } from '@/domain/profile'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { CampoDoApelido } from '@/features/perfil/CampoDoApelido'
import { FolhaDoAno } from '@/features/perfil/FolhaDoAno'
import passarinho from '../../../assets/marca/passarinho.png'

type Props = {
  /** Guarda o perfil. Se rejeitar, a tela avisa e mantém o que foi escrito. */
  aoCriar: (dados: ProfileData) => Promise<void>
  /** Para quem já tem um diário em outro aparelho. */
  aoTrazerCopia: () => void
}

/** A primeira tela, uma só: pede o apelido e o ano escolar, e nada mais. */
export function TelaBoasVindas({ aoCriar, aoTrazerCopia }: Props) {
  const cores = useColors()
  const { localidade, textos } = useLocalidade()
  const { onboarding: boasVindas } = textos
  const [apelido, setApelido] = useState('')
  const [anoEscolar, setAnoEscolar] = useState<number | null>(null)
  const [escolhendoAno, setEscolhendoAno] = useState(false)
  const [faltaApelido, setFaltaApelido] = useState(false)
  const [situacao, setSituacao] = useState<'parada' | 'guardando' | 'falhou'>('parada')
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null)
  const campoApelido = useRef<ComponentRef<typeof TextInput>>(null)
  const topoDoApelido = useRef(0)
  const guardando = situacao === 'guardando'

  function escolherAno() {
    Keyboard.dismiss()
    setEscolhendoAno(true)
  }

  function pedirApelido() {
    setFaltaApelido(true)
    campoApelido.current?.focus()
    // O foco sozinho não basta: em um campo já focado ele não faz nada, e o erro fica fora da vista.
    rolagem.current?.scrollTo({ y: topoDoApelido.current, animated: false })
  }

  async function abrirDiario() {
    if (apelido.trim() === '') return pedirApelido()
    // Em vez de um erro, abre a lista com o que falta.
    if (anoEscolar === null) return escolherAno()

    setSituacao('guardando')
    try {
      await aoCriar({ nickname: apelido, grade: anoEscolar, region: localidade.code })
    } catch {
      setSituacao('falhou')
    }
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.background }]}>
      {/* No iPhone, quem abre espaço para o teclado é a própria ScrollView. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={estilos.tela}
      >
        <ScrollView
          ref={rolagem}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.conteudo}
        >
          {/* Enfeite: o leitor de tela começa pelo título. */}
          <Image
            source={passarinho}
            accessible={false}
            importantForAccessibility="no"
            style={estilos.desenho}
          />
          <AppText variant="title" header>
            {boasVindas.title}
          </AppText>
          <AppText>{boasVindas.description}</AppText>

          <View onLayout={({ nativeEvent }) => (topoDoApelido.current = nativeEvent.layout.y)}>
            <CampoDoApelido
              ref={campoApelido}
              valor={apelido}
              aoMudar={(valor) => {
                setApelido(valor)
                setFaltaApelido(false)
              }}
              erro={faltaApelido ? boasVindas.nicknameMissing : undefined}
            />
          </View>
          <Button
            variant="secondary"
            icon={GraduationCap}
            label={
              anoEscolar === null
                ? boasVindas.selectGrade
                : boasVindas.selectedGrade(localidade.grades[anoEscolar] ?? '')
            }
            onPress={escolherAno}
          />

          <View style={estilos.avisos}>
            {[
              { texto: boasVindas.notices.device, icone: LockKeyhole },
              { texto: boasVindas.notices.limits, icone: Info },
              { texto: boasVindas.notices.plan, icone: ClipboardList },
            ].map(({ texto, icone }) => (
              <View key={texto} style={estilos.aviso}>
                <Icon glyph={icone} color="accent" />
                <AppText variant="caption" color="textSecondary" style={estilos.textoDoAviso}>
                  {texto}
                </AppText>
              </View>
            ))}
          </View>

          {situacao === 'falhou' && <ErrorMessage text={boasVindas.saveFailed} />}
          <Button
            label={guardando ? boasVindas.opening : boasVindas.open}
            busy={guardando}
            onPress={() => void abrirDiario()}
          />
          <Button
            variant="text"
            label={boasVindas.restoreBackup}
            disabled={guardando}
            onPress={aoTrazerCopia}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <FolhaDoAno
        visivel={escolhendoAno}
        escolhido={anoEscolar}
        aoFechar={() => setEscolhendoAno(false)}
        aoEscolher={(ano) => {
          setAnoEscolar(ano)
          setEscolhendoAno(false)
        }}
      />
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: SPACE.l, gap: SPACE.l },
  desenho: {
    width: '100%',
    maxWidth: 480,
    height: undefined,
    aspectRatio: 680 / 260,
    alignSelf: 'center',
    borderRadius: RADIUS.card,
  },
  avisos: { gap: SPACE.m },
  aviso: { flexDirection: 'row', gap: SPACE.m },
  textoDoAviso: { flex: 1 },
})
