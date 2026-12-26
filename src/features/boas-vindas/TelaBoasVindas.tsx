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

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Icone } from '@/design-system/Icone'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO, RAIO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import type { DadosDoPerfil } from '@/domain/perfil'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import passarinho from '../../../assets/marca/passarinho.png'

type Props = {
  /** Guarda o perfil. Se rejeitar, a tela avisa e mantém o que foi escrito. */
  aoCriar: (dados: DadosDoPerfil) => Promise<void>
  /** Para quem já tem um diário em outro aparelho. */
  aoTrazerCopia: () => void
}

/** A primeira tela, uma só: pede o apelido e o ano escolar, e nada mais. */
export function TelaBoasVindas({ aoCriar, aoTrazerCopia }: Props) {
  const cores = useCores()
  const { localidade, textos } = useLocalidade()
  const { boasVindas, navegacao } = textos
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
      await aoCriar({ apelido, anoEscolar, localidade: localidade.codigo })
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
            <Campo
              ref={campoApelido}
              rotulo={boasVindas.apelido}
              valor={apelido}
              aoMudar={(valor) => {
                setApelido(valor)
                setFaltaApelido(false)
              }}
              exemplo={boasVindas.exemploDeApelido}
              ajuda={boasVindas.ajudaDoApelido}
              erro={faltaApelido ? boasVindas.faltaApelido : undefined}
              teclado={{
                autoCapitalize: 'words',
                autoComplete: 'off',
                autoCorrect: false,
                maxLength: 18,
                returnKeyType: 'done',
              }}
            />
          </View>
          <Botao
            tipo="secundario"
            icone={GraduationCap}
            rotulo={
              anoEscolar === null
                ? boasVindas.escolherAno
                : boasVindas.anoEscolhido(localidade.anosEscolares[anoEscolar] ?? '')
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

      <FolhaInferior
        visivel={escolhendoAno}
        titulo={boasVindas.anoEscolar}
        textoFechar={navegacao.fechar}
        aoFechar={() => setEscolhendoAno(false)}
      >
        <ListaDeOpcoes
          rotulo={boasVindas.perguntaDoAno}
          opcoes={localidade.anosEscolares.map((ano, posicao) => ({
            valor: String(posicao),
            rotulo: ano,
          }))}
          escolhida={anoEscolar === null ? null : String(anoEscolar)}
          aoEscolher={(valor) => {
            setAnoEscolar(Number(valor))
            setEscolhendoAno(false)
          }}
        />
      </FolhaInferior>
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
