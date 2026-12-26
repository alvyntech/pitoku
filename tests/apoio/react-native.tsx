// Troca o React Native nos testes de componentes (veja vitest.config.mts). Cada peça vira um elemento
// com o mesmo nome e as mesmas props, o bastante para conferir estilos, papéis e toques sem simulador.
// Não mede layout: para uma estimativa há o medir.ts, e a palavra final é do aparelho.
import { createElement, Fragment, type ReactNode } from 'react'

import { peca, type Props } from './peca'

export const View = peca('View')
export const Text = peca('Text')
export const TextInput = peca('TextInput')
export const Pressable = peca('Pressable')
export const Image = peca('Image')
export const KeyboardAvoidingView = peca('KeyboardAvoidingView')
export const ScrollView = ({ contentContainerStyle, children, ...props }: Props) =>
  createElement(
    'ScrollView',
    props,
    createElement('View', { style: contentContainerStyle }, children),
  )
export const Modal = ({ visible, ...props }: Props) =>
  visible ? createElement('Modal', props) : null

type PropsDaLista = Props & {
  sections: { data: unknown[] }[]
  keyExtractor: (item: unknown) => string
  renderItem: (item: { item: unknown }) => ReactNode
  renderSectionHeader: (secao: { section: unknown }) => ReactNode
  ListHeaderComponent: ReactNode
}
/** Monta todos os itens. A de verdade só monta os que estão perto da tela. */
export const SectionList = ({
  sections,
  keyExtractor,
  renderItem,
  renderSectionHeader,
  ListHeaderComponent,
  contentContainerStyle,
  ...props
}: PropsDaLista) =>
  createElement(
    'SectionList',
    props,
    createElement(
      'View',
      { style: contentContainerStyle },
      ListHeaderComponent,
      sections.map((section, i) =>
        createElement(
          Fragment,
          { key: i },
          renderSectionHeader({ section }),
          section.data.map((item) =>
            createElement(Fragment, { key: keyExtractor(item) }, renderItem({ item })),
          ),
        ),
      ),
    ),
  )

export const StyleSheet = {
  create: <T,>(estilos: T) => estilos,
  absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
}

type BotaoDoAlerta = { text: string; style?: string; onPress?: () => void }
type Alerta = { titulo: string; mensagem?: string; botoes: BotaoDoAlerta[] }

export const sistema = {
  modo: 'light' as 'light' | 'dark',
  fontScale: 1,
  reduzirMovimento: false,
  anuncios: [] as string[],
  /** O rótulo de cada campo que recebeu foco pelo código. */
  focos: [] as string[],
  /** A altura de cada rolagem pedida pelo código. */
  rolagens: [] as number[],
  largura: 360,
  alertas: [] as Alerta[],
  linksAbertos: [] as string[],
  /** Como em um aparelho sem navegador. */
  semNavegador: false,
}

export const Platform = { OS: 'ios' as 'ios' | 'android' }
export const useColorScheme = () => sistema.modo
export const useWindowDimensions = () => ({ width: sistema.largura, fontScale: sistema.fontScale })
export const Alert = {
  alert: (titulo: string, mensagem?: string, botoes: BotaoDoAlerta[] = []) =>
    void sistema.alertas.push({ titulo, mensagem, botoes }),
}
export const Linking = {
  openURL: async (url: string) => {
    if (sistema.semNavegador) throw new Error('Nenhum app abre este endereço')
    sistema.linksAbertos.push(url)
  },
}
type EscutaDoApp = (estado: string) => void
const escutasDoApp = new Set<EscutaDoApp>()
export const AppState = {
  addEventListener: (_: 'change', escuta: EscutaDoApp) => {
    escutasDoApp.add(escuta)
    return { remove: () => void escutasDoApp.delete(escuta) }
  },
}
/** Como quando a pessoa sai do app, ou volta para ele. */
export const mudarEstadoDoApp = (estado: 'active' | 'background') =>
  escutasDoApp.forEach((escuta) => escuta(estado))
export const Keyboard = { dismiss: () => {} }
export const Appearance = { setColorScheme: () => {} }
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => sistema.reduzirMovimento,
  addEventListener: () => ({ remove: () => {} }),
  announceForAccessibilityWithOptions: (texto: string) => sistema.anuncios.push(texto),
}
