// Troca o React Native nos testes de componentes (veja vitest.config.mts). Cada peça vira um elemento
// com o mesmo nome e as mesmas props, o bastante para conferir estilos, papéis e toques sem simulador.
// Não mede layout: para uma estimativa há o medir.ts, e a palavra final é do aparelho.
import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react'

import { peca, type Props } from './host-component'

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
type Alerta = { title: string; mensagem?: string; botoes: BotaoDoAlerta[] }

export const sistema = {
  modo: 'light' as 'light' | 'dark',
  /** O modo que o app fixou por cima do que o aparelho usa. */
  modoFixado: 'auto' as 'auto' | 'light' | 'dark',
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
const escutasDoModo = new Set<() => void>()
export const Appearance = {
  setColorScheme: (modo: typeof sistema.modoFixado) => {
    sistema.modoFixado = modo
    escutasDoModo.forEach((escuta) => escuta())
  },
}
/** Como quando o aparelho muda de modo com o app aberto. */
export const mudarModoDoAparelho = (modo: typeof sistema.modo) => {
  sistema.modo = modo
  escutasDoModo.forEach((escuta) => escuta())
}
export const useColorScheme = () =>
  useSyncExternalStore(
    (escuta) => {
      escutasDoModo.add(escuta)
      return () => escutasDoModo.delete(escuta)
    },
    () => (sistema.modoFixado === 'auto' ? sistema.modo : sistema.modoFixado),
  )
export const useWindowDimensions = () => ({ width: sistema.largura, fontScale: sistema.fontScale })
export const Alert = {
  alert: (titulo: string, mensagem?: string, botoes: BotaoDoAlerta[] = []) =>
    void sistema.alertas.push({ title: titulo, mensagem, botoes }),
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
type EscutaDoMovimento = (reduzir: boolean) => void
const escutasDoMovimento = new Set<EscutaDoMovimento>()
/** Como quando a pessoa liga “reduzir movimento” no aparelho com o app aberto. */
export const mudarMovimentoDoAparelho = (reduzir: boolean) => {
  sistema.reduzirMovimento = reduzir
  escutasDoMovimento.forEach((escuta) => escuta(reduzir))
}
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => sistema.reduzirMovimento,
  addEventListener: (_: 'reduceMotionChanged', escuta: EscutaDoMovimento) => {
    escutasDoMovimento.add(escuta)
    return { remove: () => void escutasDoMovimento.delete(escuta) }
  },
  announceForAccessibilityWithOptions: (texto: string) => sistema.anuncios.push(texto),
}
