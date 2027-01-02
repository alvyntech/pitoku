import { describe, expect, it } from 'vitest'

import {
  ajustarResumo,
  editarItem,
  esconderItem,
  mostrarItem,
  SEM_AJUSTES,
  tirarEdicao,
  type AjustesDoResumo,
} from './summary-adjustments'
import { textoDoResumo, type ItemDoResumo, type Resumo, type SecaoDoResumoId } from './summary'

const item = (id: string, texto = `Fato ${id}`, outros: Partial<ItemDoResumo> = {}) => ({
  id,
  texto,
  fatos: texto,
  pergunta: null,
  prioritario: false,
  ...outros,
})
const secao = (id: SecaoDoResumoId, itens: ItemDoResumo[]) => ({
  id,
  titulo: id,
  vazio: `${id} vazio`,
  itens,
})
const resumo = (contagem = '3 dias'): Resumo => ({
  titulo: 'Reunião',
  subtitulo: 'Léo',
  secoes: [
    secao('funcionou', [item('f1'), item('f2')]),
    secao('dias', [item('contagem', contagem), item('d1')]),
    secao('incidentes', []),
    secao('metas', [item('m1', 'Meta', { pergunta: 'Como saber?', prioritario: true })]),
  ],
  assinatura: 'Família',
})
const congelar = <T>(valor: T): T => {
  if (typeof valor === 'object' && valor !== null) {
    Object.values(valor).forEach(congelar)
    Object.freeze(valor)
  }
  return valor
}
const ajustar = (ajustes: AjustesDoResumo, original = resumo()) =>
  ajustarResumo(congelar(original), congelar(ajustes), 'Nenhum exemplo')
const editar = (id: string, original: string, novo: string, ajustes = SEM_AJUSTES) =>
  editarItem(ajustes, { id, fatos: original }, original, novo)

it('sem ajustes, o resumo é o mesmo', () => {
  expect(textoDoResumo(ajustar(SEM_AJUSTES).resumo)).toBe(textoDoResumo(resumo()))
})

describe('esconder', () => {
  it('tira do resumo e mantém na lista da família, para voltar atrás', () => {
    const ajustes = esconderItem(SEM_AJUSTES, 'd1')
    const { resumo: novo, secoes, escondidos } = ajustar(ajustes)
    expect(textoDoResumo(novo)).not.toContain('Fato d1')
    expect(textoDoResumo(novo)).toContain('3 dias')
    expect(secoes[1]!.itens.map(({ id, escondido }) => [id, escondido])).toEqual([
      ['contagem', false],
      ['d1', true],
    ])
    expect(escondidos).toBe(1)
    expect(mostrarItem(ajustes, 'd1')).toEqual(SEM_AJUSTES)
  })

  it('todos os itens de uma seção a tira da página, sem dizer que não há registros', () => {
    const { resumo: novo } = ajustar(esconderItem(SEM_AJUSTES, 'm1'))
    expect(novo.secoes.map(({ id }) => id)).toEqual(['funcionou', 'dias', 'incidentes'])
    expect(novo.secoes[2]!.vazio).toBe('incidentes vazio')
  })

  it('“O que funcionou” continua abrindo, mesmo com todos os exemplos escondidos', () => {
    const { resumo: novo } = ajustar(esconderItem(esconderItem(SEM_AJUSTES, 'f1'), 'f2'))
    expect(novo.secoes[0]).toMatchObject({ id: 'funcionou', itens: [], vazio: 'Nenhum exemplo' })
  })

  it('um item que não está neste período não entra na conta', () => {
    expect(ajustar(esconderItem(SEM_AJUSTES, 'de-outro-periodo')).escondidos).toBe(0)
  })
})

describe('editar', () => {
  it('troca o texto só no resumo, em uma linha, e mantém a pergunta da meta', () => {
    const { resumo: novo, secoes } = ajustar(editar('m1', 'Meta', ' Meta\ncom outras palavras '))
    expect(textoDoResumo(novo)).toContain('• Meta com outras palavras\n  Como saber?')
    expect(secoes[3]!.itens[0]!.edicao).toBe('em_uso')
  })

  it('escrever o texto original de novo desfaz a edição', () => {
    const editado = editar('d1', 'Fato d1', 'Outro')
    expect(editar('d1', 'Fato d1', 'Fato d1 ', editado)).toEqual(SEM_AJUSTES)
    expect(tirarEdicao(editado, 'd1')).toEqual(SEM_AJUSTES)
  })

  it('um texto em branco não muda nada', () => {
    expect(editar('d1', 'Fato d1', ' \n ')).toBe(SEM_AJUSTES)
  })

  it('sai de uso quando os fatos mudam, avisa e volta se eles voltarem', () => {
    const ajustes = editar('contagem', '3 dias', 'Três dias inteiros')
    const outro = ajustar(ajustes, resumo('9 dias'))
    expect(textoDoResumo(outro.resumo)).toContain('9 dias')
    expect(textoDoResumo(outro.resumo)).not.toContain('Três dias inteiros')
    expect(outro.antigas).toBe(1)
    expect(ajustar(esconderItem(ajustes, 'contagem'), resumo('9 dias')).antigas).toBe(0)

    const deVolta = ajustar(ajustes)
    expect(textoDoResumo(deVolta.resumo)).toContain('Três dias inteiros')
    expect(deVolta.antigas).toBe(0)
  })
})
