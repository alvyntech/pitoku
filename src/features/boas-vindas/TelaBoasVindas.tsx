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

import { Botao } from '@/design-system/Button'
import { Icone } from '@/design-system/Icon'
import { MensagemDeErro } from '@/design-system/ErrorMessage'
import { Texto } from '@/design-system/AppText'
import { ESPACO, RAIO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useColors'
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
  const cores = useCores()
  const { localidade, textos } = useLocalidade()
  const { boasVindas } = textos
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
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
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
          <Texto variante="titulo" cabecalho>
            {boasVindas.titulo}
          </Texto>
          <Texto>{boasVindas.descricao}</Texto>

          <View onLayout={({ nativeEvent }) => (topoDoApelido.current = nativeEvent.layout.y)}>
            <CampoDoApelido
              ref={campoApelido}
              valor={apelido}
              aoMudar={(valor) => {
                setApelido(valor)
                setFaltaApelido(false)
              }}
              erro={faltaApelido ? boasVindas.faltaApelido : undefined}
            />
          </View>
          <Botao
            tipo="secundario"
            icone={GraduationCap}
            rotulo={
              anoEscolar === null
                ? boasVindas.escolherAno
                : boasVindas.anoEscolhido(localidade.grades[anoEscolar] ?? '')
            }
            aoTocar={escolherAno}
          />

          <View style={estilos.avisos}>
            {[
              { texto: boasVindas.avisos.aparelho, icone: LockKeyhole },
              { texto: boasVindas.avisos.limites, icone: Info },
              { texto: boasVindas.avisos.plano, icone: ClipboardList },
            ].map(({ texto, icone }) => (
              <View key={texto} style={estilos.aviso}>
                <Icone desenho={icone} cor="destaque" />
                <Texto variante="apoio" cor="textoSecundario" estilo={estilos.textoDoAviso}>
                  {texto}
                </Texto>
              </View>
            ))}
          </View>

          {situacao === 'falhou' && <MensagemDeErro texto={boasVindas.naoGuardou} />}
          <Botao
            rotulo={guardando ? boasVindas.abrindo : boasVindas.abrir}
            ocupado={guardando}
            aoTocar={() => void abrirDiario()}
          />
          <Botao
            tipo="texto"
            rotulo={boasVindas.trazerCopia}
            desativado={guardando}
            aoTocar={aoTrazerCopia}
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
  conteudo: { padding: ESPACO.g, gap: ESPACO.g },
  desenho: {
    width: '100%',
    maxWidth: 480,
    height: undefined,
    aspectRatio: 680 / 260,
    alignSelf: 'center',
    borderRadius: RAIO.cartao,
  },
  avisos: { gap: ESPACO.m },
  aviso: { flexDirection: 'row', gap: ESPACO.m },
  textoDoAviso: { flex: 1 },
})
