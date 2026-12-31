// Cores, espaços, raios e textos do app. Vêm de docs/design/branding/README.md e do protótipo.
// Os testes ao lado conferem o contraste WCAG 2.2 AA de cada par nos dois modos.

const claro = {
  fundo: '#f7f8fc',
  cartao: '#ffffff',
  suave: '#f5f6fb',
  texto: '#201c3e',
  textoSecundario: '#676782',
  /** Só separa e enfeita. Onde a borda mostra o que é tocável, use `contorno`. */
  linha: '#e6e6f0',
  /** Borda de campo e marca de opção: 3:1 com o fundo, que a `linha` não alcança. */
  contorno: '#82819d',
  acao: '#6237e9',
  acaoPressionada: '#5021d6',
  acaoPerigo: '#b22a3c',
  acaoPerigoPressionada: '#96202f',
  textoSobreAcao: '#ffffff',
  destaque: '#5c32da',
  destaqueSuave: '#f0ebff',
  positivo: '#067258',
  positivoSuave: '#e0f7ef',
  aguardando: '#9c4b0c',
  aguardandoSuave: '#fff2dc',
  perigo: '#bb3342',
  aviso: '#231e44',
  avisoPressionado: '#3a3363',
  textoSobreAviso: '#ffffff',
  destaqueSobreAviso: '#e6dbff',
  iconeSobreAviso: '#62eed1',
  /** Cobre a tela atrás da folha inferior. */
  veu: '#19133266',
}

/** A folha da reunião é papel impresso em preto e branco: igual nos dois modos. */
export const PAPEL = { fundo: '#ffffff', texto: '#1a1a1a', linha: '#767676' }

export type Cores = typeof claro
export type Cor = keyof Cores

const escuro: Cores = {
  ...claro,
  fundo: '#131321',
  cartao: '#1e1e31',
  suave: '#28283f',
  texto: '#f4f3ff',
  textoSecundario: '#b5b4cf',
  linha: '#34334c',
  contorno: '#8988a8',
  destaque: '#bfabff',
  destaqueSuave: '#342958',
  positivo: '#80ead2',
  positivoSuave: '#153c36',
  aguardando: '#ffc484',
  aguardandoSuave: '#422e22',
  perigo: '#ff94a2',
}

export const CORES = { claro, escuro }

export const ESPACO = { pp: 4, p: 8, m: 12, g: 16, gg: 24, xg: 32 }

export const RAIO = { campo: 12, botao: 13, cartao: 20, folha: 22, etiqueta: 50 }

/** Em dp no Android e pt no iOS. Cobre os 48 dp e os 44 pt pedidos nas convenções. */
export const TOQUE_MINIMO = 48

// Os pesos disponíveis são os que o expo-font embute, em app.json.
//
// Com letra grande, o Android 14 aumenta cada valor por uma curva: quanto maior o número, menos ele
// cresce. O lineHeight, maior que o fontSize, fica para trás e aperta as linhas. Por isso títulos e
// etiqueta usam a altura natural da fonte, e os outros têm folga para a curva. O teste ao lado confere.
export const TEXTO = {
  marca: { fontFamily: 'Montserrat', fontWeight: '600', fontSize: 32 },
  titulo: { fontFamily: 'Inter', fontWeight: '700', fontSize: 28 },
  secao: { fontFamily: 'Inter', fontWeight: '700', fontSize: 20 },
  corpo: { fontFamily: 'Inter', fontWeight: '400', fontSize: 16, lineHeight: 24 },
  rotulo: { fontFamily: 'Inter', fontWeight: '600', fontSize: 15, lineHeight: 23 },
  apoio: { fontFamily: 'Inter', fontWeight: '400', fontSize: 14, lineHeight: 22 },
  etiqueta: { fontFamily: 'Inter', fontWeight: '600', fontSize: 13 },
} as const

export type VarianteDeTexto = keyof typeof TEXTO
