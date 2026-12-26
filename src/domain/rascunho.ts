import { conferirData, type Data } from './data'
import { DadosInvalidos } from './dados-invalidos'
import {
  CAMPOS_DO_TIPO,
  MEIOS,
  PAPEIS,
  TIPOS_DE_REGISTRO,
  type Meio,
  type NovoRegistro,
  type Papel,
  type TipoDeRegistro,
} from './registro'

/** Um registro que ainda está sendo escrito. Guarda o que a pessoa digitou, sem corrigir. */
export type Rascunho = {
  tipo: TipoDeRegistro
  data: Data
  nota: string
  papel: Papel | null
  meio: Meio | null
  /** Como foi digitado, porque “1,” é um passo no meio de “1,5”. */
  horasFora: string
  aguardandoResposta: boolean
  apoioId: string | null
}

export const novoRascunho = (tipo: TipoDeRegistro, data: Data): Rascunho => ({
  tipo,
  data,
  nota: '',
  papel: null,
  meio: null,
  horasFora: '',
  aguardandoResposta: false,
  apoioId: null,
})

/** O tipo pede este campo? O resto fica no rascunho, para o caso de a pessoa voltar ao tipo anterior. */
export const pede = (
  { tipo }: Pick<Rascunho, 'tipo'>,
  campo: 'papel' | 'meio' | 'horasFora' | 'aguardandoResposta' | 'apoioId',
): boolean => CAMPOS_DO_TIPO[tipo].includes(campo)

const CAMPOS_OPCIONAIS = ['papel', 'meio', 'horasFora', 'aguardandoResposta', 'apoioId'] as const

/** Os campos com algo escrito, mesmo os que o tipo não mostra. A nota fica de fora: todo tipo a tem. */
const preenchidos = (rascunho: Rascunho) =>
  CAMPOS_OPCIONAIS.filter((campo) => {
    const valor = rascunho[campo]
    return typeof valor === 'string' ? valor.trim() !== '' : valor === true
  })

/** Há algo à vista que se perderia? O tipo e a data não contam: um toque os traz de volta. */
export const temConteudo = (rascunho: Rascunho): boolean =>
  rascunho.nota.trim() !== '' || preenchidos(rascunho).some((campo) => pede(rascunho, campo))

/** Como `temConteudo`, mas conta também o que volta se a pessoa trocar de tipo outra vez. */
export const temAlgoEscrito = (rascunho: Rascunho): boolean =>
  rascunho.nota.trim() !== '' || preenchidos(rascunho).length > 0

/** Lê “1,5” ou “1.5”. Em branco é nulo. */
export function lerHoras(texto: string): number | null {
  const limpo = texto.trim()
  if (limpo === '') return null
  const horas = /^\d+([.,]\d*)?$/.test(limpo) ? Number(limpo.replace(',', '.')) : NaN
  if (!(horas <= 24)) throw new DadosInvalidos('horasFora')
  return horas
}

/** O contrário de `lerHoras`: mostra 1.5 como “1,5”. */
export const escreverHoras = (horas: number | null): string =>
  horas === null ? '' : String(horas).replace('.', ',')

export function horasValidas(texto: string): boolean {
  try {
    lerHoras(texto)
    return true
  } catch {
    return false
  }
}

/** Só passa adiante o que a pessoa informou. Nada é deduzido da nota. */
export const registroDoRascunho = (rascunho: Rascunho): NovoRegistro => ({
  ...rascunho,
  // Horas mal escritas antes de trocar de tipo não podem impedir de guardar.
  horasFora: pede(rascunho, 'horasFora') ? lerHoras(rascunho.horasFora) : null,
})

export const ehTipo = (valor: unknown): valor is TipoDeRegistro =>
  (TIPOS_DE_REGISTRO as readonly unknown[]).includes(valor)

const daLista = <T extends string>(valor: unknown, lista: readonly T[]): T | null =>
  lista.find((item) => item === valor) ?? null
const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '')

/**
 * Lê o que foi guardado, talvez por outra versão do app. Um campo que não serve fica vazio, para não
 * perder o resto. Sem tipo ou data não há rascunho.
 */
export function lerRascunho(json: string): Rascunho | null {
  try {
    const lido = JSON.parse(json) as Record<string, unknown>
    if (!ehTipo(lido.tipo)) return null
    return {
      tipo: lido.tipo,
      data: conferirData(texto(lido.data)),
      nota: texto(lido.nota),
      papel: daLista(lido.papel, PAPEIS),
      meio: daLista(lido.meio, MEIOS),
      horasFora: texto(lido.horasFora),
      aguardandoResposta: lido.aguardandoResposta === true,
      apoioId: texto(lido.apoioId) || null,
    }
  } catch {
    return null
  }
}
