import { expect, it } from 'vitest'

import {
  dadosDaEdicao,
  edicaoDoRegistro,
  edicaoMudou,
  respostaAntesDaConversa,
  situacaoDaResposta,
} from './entry-edit'
import { mudarRegistro, prepararRegistro, type NovoRegistro } from './entry'

const EXEMPLOS: NovoRegistro[] = [
  { tipo: 'dia_completo', data: '2026-03-02' },
  { tipo: 'dia_encurtado', data: '2026-03-02', horasFora: 1.25, papel: 'direcao', nota: 'Saiu.' },
  { tipo: 'ficar_em_casa', data: '2026-03-02', papel: 'secretaria' },
  { tipo: 'incidente', data: '2026-03-02', papel: 'colega_a', nota: 'O sinal\ntocou.' },
  { tipo: 'conversa', data: '2026-03-02', meio: 'email', aguardandoResposta: true },
  { tipo: 'conversa', data: '2026-03-02', papel: 'professor', respondidaEm: '2026-03-04' },
  { tipo: 'funcionou', data: '2026-03-02', apoioId: 'apoio-1' },
]
const conversa = edicaoDoRegistro(prepararRegistro(EXEMPLOS[5]!))

it.each(EXEMPLOS)('abrir e guardar $tipo sem mexer não muda nada', (exemplo) => {
  const dados = prepararRegistro(exemplo)
  expect(mudarRegistro(dados, dadosDaEdicao(edicaoDoRegistro(dados)))).toEqual(dados)
})

it('limpar um campo também é uma mudança', () => {
  const antes = prepararRegistro(EXEMPLOS[1]!)
  const edicao = { ...edicaoDoRegistro(antes), nota: '', papel: null, horasFora: '' }
  expect(edicaoMudou(edicaoDoRegistro(antes), edicao)).toBe(true)
  expect(mudarRegistro(antes, dadosDaEdicao(edicao))).toMatchObject({
    nota: null,
    papel: null,
    horasFora: null,
  })
})

it('a resposta vai de respondida a aguardando e a não informada', () => {
  const antes = prepararRegistro(EXEMPLOS[5]!)
  expect(situacaoDaResposta(conversa)).toBe('respondida')

  // O dia fica na tela, mas não vai para o diário.
  const aguardando = { ...conversa, aguardandoResposta: true }
  expect(situacaoDaResposta(aguardando)).toBe('aguardando')
  expect(mudarRegistro(antes, dadosDaEdicao(aguardando))).toMatchObject({
    aguardandoResposta: true,
    respondidaEm: null,
  })

  const nenhuma = { ...conversa, respondidaEm: null }
  expect(situacaoDaResposta(nenhuma)).toBe('nenhuma')
  expect(mudarRegistro(antes, dadosDaEdicao(nenhuma))).toMatchObject({
    aguardandoResposta: false,
    respondidaEm: null,
  })
})

it('acusa a resposta antes da conversa, e só quando ela vai para o diário', () => {
  expect(respostaAntesDaConversa(conversa)).toBe(false)
  expect(respostaAntesDaConversa({ ...conversa, data: '2026-03-04' })).toBe(false)
  const antes = { ...conversa, data: '2026-03-05' }
  expect(respostaAntesDaConversa(antes)).toBe(true)
  expect(respostaAntesDaConversa({ ...antes, aguardandoResposta: true })).toBe(false)
  expect(respostaAntesDaConversa({ ...antes, tipo: 'incidente' })).toBe(false)
})
