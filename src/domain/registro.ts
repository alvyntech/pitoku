import { conferirData, type Data } from './data'
import { DadosInvalidos } from './dados-invalidos'
import { textoOuNulo } from './texto'

// Os valores abaixo ficam no banco e na cópia. Não mudam depois de publicados. O nome que aparece
// na tela vem dos textos e da localidade.

export const TIPOS_DE_REGISTRO = [
  'dia_completo',
  'dia_encurtado',
  'ficar_em_casa',
  'incidente',
  'conversa',
  'funcionou',
] as const
export type TipoDeRegistro = (typeof TIPOS_DE_REGISTRO)[number]

/** Quem participou. É uma lista fechada, para nunca receber o nome de uma pessoa. */
export const PAPEIS = [
  'professor',
  'professor_especializado',
  'profissional_de_apoio',
  'direcao',
  'coordenacao',
  'secretaria',
  'colega_a',
  'outro',
] as const
export type Papel = (typeof PAPEIS)[number]

export const MEIOS = ['whatsapp', 'email', 'ligacao', 'bilhete', 'reuniao', 'pessoalmente'] as const
export type Meio = (typeof MEIOS)[number]

export type DadosDoRegistro = {
  tipo: TipoDeRegistro
  data: Data
  nota: string | null
  papel: Papel | null
  meio: Meio | null
  horasFora: number | null
  aguardandoResposta: boolean
  /** O dia em que a escola respondeu à conversa, informado pela família. */
  respondidaEm: Data | null
  apoioId: string | null
}

export type Registro = DadosDoRegistro & {
  id: string
  perfilId: string
  /** O instante em que foi guardado, em ISO 8601 e UTC. */
  criadoEm: string
}

/** Como o registro estava antes de uma edição. */
export type VersaoDoRegistro = {
  id: string
  /** O instante da edição que substituiu esta versão, em ISO 8601 e UTC. */
  alteradoEm: string
  dados: DadosDoRegistro
}

/** O tipo vem do botão tocado. A data é o único campo que a família precisa preencher. */
export type NovoRegistro = Pick<DadosDoRegistro, 'tipo' | 'data'> & Partial<DadosDoRegistro>

type CampoDoTipo = Exclude<keyof DadosDoRegistro, 'tipo' | 'data' | 'nota'>

/** O que cada tipo aceita, além da data e da nota. */
export const CAMPOS_DO_TIPO: Record<TipoDeRegistro, readonly CampoDoTipo[]> = {
  dia_completo: [],
  dia_encurtado: ['horasFora', 'papel'],
  ficar_em_casa: ['papel'],
  incidente: ['papel'],
  conversa: ['papel', 'meio', 'aguardandoResposta', 'respondidaEm'],
  funcionou: ['apoioId'],
}

function daLista<T extends string>(valor: T | null, lista: readonly T[], campo: string): T | null {
  if (valor !== null && !lista.includes(valor)) throw new DadosInvalidos(campo)
  return valor
}

/**
 * Confere e completa os dados antes de guardar. Um campo que não é do tipo fica vazio: ao trocar uma
 * conversa por um incidente, o meio sai do registro e continua na versão anterior.
 */
export function prepararRegistro(dados: NovoRegistro): DadosDoRegistro {
  const { tipo } = dados
  if (!TIPOS_DE_REGISTRO.includes(tipo)) throw new DadosInvalidos('tipo')

  const campo = <C extends CampoDoTipo>(nome: C) =>
    CAMPOS_DO_TIPO[tipo].includes(nome) ? (dados[nome] ?? null) : null

  const horasFora = campo('horasFora')
  if (horasFora !== null && !(horasFora >= 0 && horasFora <= 24)) {
    throw new DadosInvalidos('horasFora')
  }
  const aguardandoResposta = campo('aguardandoResposta') ?? false
  const respondidaEm = aguardandoResposta ? null : campo('respondidaEm')

  return {
    tipo,
    data: conferirData(dados.data),
    nota: textoOuNulo(dados.nota),
    papel: daLista(campo('papel'), PAPEIS, 'papel'),
    meio: daLista(campo('meio'), MEIOS, 'meio'),
    horasFora,
    aguardandoResposta,
    respondidaEm: respondidaEm === null ? null : conferirData(respondidaEm, 'respondidaEm'),
    apoioId: campo('apoioId'),
  }
}

/** Informar só o dia da resposta já basta para a conversa deixar de aguardar. */
export function mudarRegistro(
  antes: DadosDoRegistro,
  mudancas: Partial<DadosDoRegistro>,
): DadosDoRegistro {
  const respondida = mudancas.respondidaEm != null ? { aguardandoResposta: false } : {}
  return prepararRegistro({ ...antes, ...respondida, ...mudancas })
}

export function mesmosDados(a: DadosDoRegistro, b: DadosDoRegistro): boolean {
  return (Object.keys(a) as (keyof DadosDoRegistro)[]).every((campo) => a[campo] === b[campo])
}
