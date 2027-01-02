import { beforeEach, describe, expect, it } from 'vitest'

import { supportsToReview } from '@/domain/plan'
import { newDraft } from '@/domain/draft'
import type { NewEntry } from '@/domain/entry'
import { criarRepositorios, type Repositorios } from '.'
import type { Conexao } from '../database/connection'
import { conexaoDeTeste } from '../database/test-connection'
import { migrar } from '../database/migrate'

let conexao: Conexao
let repositorios: Repositorios
let perfilId: string
let hora: Date

const leo = { nickname: 'Léo', grade: 8, region: 'br' }

beforeEach(async () => {
  conexao = conexaoDeTeste()
  await migrar(conexao)
  let ultimoId = 0
  hora = new Date('2026-03-10T15:00:00.000Z')
  repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimoId}`,
    agora: () => hora,
  })
  perfilId = (await repositorios.perfis.criar(leo)).id
})

const contar = async (tabela: string) =>
  (await conexao.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${tabela}`, []))!.n

describe('perfis', () => {
  it('não há perfil antes das boas-vindas', async () => {
    await conexao.runAsync('DELETE FROM perfil', [])
    expect(await repositorios.perfis.atual()).toBeNull()
  })

  it('edita o perfil atual', async () => {
    await repositorios.perfis.editar(perfilId, { ...leo, nickname: 'Leo', grade: 9 })
    expect(await repositorios.perfis.atual()).toEqual({
      id: perfilId,
      nickname: 'Leo',
      grade: 9,
      region: 'br',
    })
  })

  it('o banco aceita mais de um perfil, cada um com os seus dados', async () => {
    const { perfis, metas, apoios, registros, revisoes } = repositorios
    const outro = (await perfis.criar({ ...leo, nickname: 'Bia' })).id
    await metas.criar(outro, { text: 'Pedir uma pausa' })
    const apoio = await apoios.criar(outro, { text: 'Pausa' })
    await revisoes.responder(apoio.id, '2026-03-10', 'yes')
    await registros.criar(outro, { type: 'full_day', date: '2026-03-10' })

    expect((await perfis.atual())?.id).toBe(perfilId)
    expect(await metas.listar(perfilId)).toEqual([])
    expect(await apoios.listar(perfilId)).toEqual([])
    expect(await revisoes.listar(perfilId, '2026-03-10', '2026-03-10')).toEqual([])
    expect(await registros.listar(perfilId)).toEqual([])
    expect(await registros.listar(outro)).toHaveLength(1)
  })
})

describe('metas e apoios', () => {
  it('cria, edita, arquiva e devolve uma meta', async () => {
    const { metas } = repositorios
    const meta = await metas.criar(perfilId, { text: 'Participar em grupo' })
    expect(await metas.listar(perfilId)).toEqual([meta])
    expect(meta).toMatchObject({ criterion: null, archived: false })

    await metas.editar(meta.id, { text: 'Participar em grupo', criterion: '3 de 5 vezes' })
    await metas.arquivar(meta.id)
    expect(await metas.listar(perfilId)).toEqual([
      { ...meta, criterion: '3 de 5 vezes', archived: true },
    ])

    await metas.arquivar(meta.id, false)
    expect(await metas.listar(perfilId)).toMatchObject([{ archived: false }])
  })

  it('arquivar uma meta não apaga registros nem revisões', async () => {
    const { metas, apoios, registros, revisoes } = repositorios
    const meta = await metas.criar(perfilId, { text: 'Participar em grupo' })
    const apoio = await apoios.criar(perfilId, { text: 'Roteiro visual' })
    await revisoes.responder(apoio.id, '2026-03-04', 'yes')
    const registro = await registros.criar(perfilId, { type: 'incident', date: '2026-03-04' })
    const revisoesAntes = await revisoes.listar(perfilId, '2026-03-04', '2026-03-04')

    await metas.arquivar(meta.id)

    expect(await metas.listar(perfilId)).toEqual([{ ...meta, archived: true }])
    expect(await registros.listar(perfilId)).toEqual([registro])
    expect(revisoesAntes).toHaveLength(1)
    expect(await revisoes.listar(perfilId, '2026-03-04', '2026-03-04')).toEqual(revisoesAntes)
  })

  it('lista na ordem de criação, mesmo criados no mesmo instante', async () => {
    const { apoios } = repositorios
    for (const texto of ['Roteiro visual', 'Tempo extra', 'Pausa']) {
      await apoios.criar(perfilId, { text: texto })
    }
    const textos = (await apoios.listar(perfilId)).map(({ text: texto }) => texto)
    expect(textos).toEqual(['Roteiro visual', 'Tempo extra', 'Pausa'])
  })

  it('arquivar um apoio não muda as revisões nem os registros dele', async () => {
    const { apoios, registros, revisoes } = repositorios
    const apoio = await apoios.criar(perfilId, { text: 'Roteiro' })
    await apoios.editar(apoio.id, { text: 'Roteiro visual' })
    await revisoes.responder(apoio.id, '2026-03-04', 'yes')
    const registro = await registros.criar(perfilId, {
      type: 'worked',
      date: '2026-03-04',
      supportId: apoio.id,
    })

    await apoios.arquivar(apoio.id)

    expect(await apoios.listar(perfilId)).toEqual([
      { ...apoio, text: 'Roteiro visual', archived: true },
    ])
    expect(await revisoes.listar(perfilId, '2026-03-04', '2026-03-04')).toHaveLength(1)
    expect(await registros.porId(registro.id)).toEqual(registro)
  })
})

describe('revisões', () => {
  it('guarda uma resposta por semana, troca e limpa', async () => {
    const { apoios, revisoes } = repositorios
    const { id } = await apoios.criar(perfilId, { text: 'Tempo extra' })
    const daSemana = () => revisoes.listar(perfilId, '2026-03-05', '2026-03-05')

    await revisoes.responder(id, '2026-03-04', 'not_sure')
    await revisoes.responder(id, '2026-03-08', 'partly')
    expect(await daSemana()).toEqual([{ supportId: id, week: '2026-03-02', answer: 'partly' }])

    await revisoes.limpar(id, '2026-03-06')
    expect(await daSemana()).toEqual([])
  })

  it('um apoio arquivado sai da próxima revisão e continua nas anteriores', async () => {
    const { apoios, revisoes } = repositorios
    const pausa = await apoios.criar(perfilId, { text: 'Pausa' })
    const tempo = await apoios.criar(perfilId, { text: 'Tempo extra' })
    await revisoes.responder(pausa.id, '2026-03-04', 'partly')
    await apoios.arquivar(pausa.id)

    const daSemana = async (dia: string) =>
      supportsToReview(
        await apoios.listar(perfilId),
        await revisoes.listar(perfilId, '2026-02-01', '2026-04-01'),
        dia,
      ).map(({ id }) => id)
    expect(await daSemana('2026-03-06')).toEqual([pausa.id, tempo.id])
    expect(await daSemana('2026-03-11')).toEqual([tempo.id])

    await apoios.arquivar(pausa.id, false)
    expect(await daSemana('2026-03-11')).toEqual([pausa.id, tempo.id])
  })

  it('lista as semanas que tocam o período, da mais recente para a mais antiga', async () => {
    const { apoios, revisoes } = repositorios
    const { id } = await apoios.criar(perfilId, { text: 'Tempo extra' })
    for (const semana of ['2026-02-23', '2026-03-02', '2026-03-09', '2026-03-16']) {
      await revisoes.responder(id, semana, 'yes')
    }
    const semanas = (await revisoes.listar(perfilId, '2026-03-08', '2026-03-15')).map(
      ({ week: semana }) => semana,
    )
    expect(semanas).toEqual(['2026-03-09', '2026-03-02'])
  })
})

describe('registros', () => {
  const conversa: NewEntry = {
    type: 'chat',
    date: '2026-03-06',
    note: 'Perguntei da prova.',
    role: 'teacher',
    channel: 'whatsapp',
    waiting: true,
  }

  it('guarda com só a data e lê igual', async () => {
    const { registros } = repositorios
    const registro = await registros.criar(perfilId, { type: 'short_day', date: '2026-03-02' })
    expect(await registros.porId(registro.id)).toEqual(registro)
    expect(registro).toMatchObject({ note: null, hoursOut: null, createdAt: hora.toISOString() })
  })

  it('guarda todos os campos e lê igual', async () => {
    const { registros } = repositorios
    const comHoras = await registros.criar(perfilId, {
      type: 'short_day',
      date: '2026-03-02',
      hoursOut: 1.25,
      role: 'principal',
      note: "Saiu cedo'; DROP TABLE registro; --",
    })
    const respondida = await registros.criar(perfilId, {
      ...conversa,
      waiting: false,
      repliedOn: '2026-03-07',
    })
    expect(await registros.porId(comHoras.id)).toEqual(comHoras)
    expect(await registros.porId(respondida.id)).toEqual(respondida)
    expect(respondida.repliedOn).toBe('2026-03-07')
  })

  it('lista do mais recente para o mais antigo e filtra', async () => {
    const { registros } = repositorios
    const criar = async (novo: NewEntry) => (await registros.criar(perfilId, novo)).id
    const antigo = await criar({ type: 'incident', date: '2026-03-01' })
    const pendente = await criar(conversa)
    const respondida = await criar({ ...conversa, waiting: false })
    const recente = await criar({ type: 'full_day', date: '2026-03-09' })
    const ids = async (filtro?: Parameters<typeof registros.listar>[1]) =>
      (await registros.listar(perfilId, filtro)).map(({ id }) => id)

    expect(await ids()).toEqual([recente, respondida, pendente, antigo])
    expect(await ids({ limite: 2 })).toEqual([recente, respondida])
    expect(await ids({ tipo: 'chat' })).toEqual([respondida, pendente])
    expect(await ids({ aguardandoResposta: true })).toEqual([pendente])
    expect(await ids({ aguardandoResposta: false })).toEqual([recente, respondida, antigo])
    expect(await ids({ de: '2026-03-01', ate: '2026-03-06' })).toEqual([
      respondida,
      pendente,
      antigo,
    ])
    expect(await ids({ tipo: 'chat', aguardandoResposta: true, ate: '2026-03-05' })).toEqual([])
  })

  it('informar só o dia da resposta tira a conversa das pendentes', async () => {
    const { registros } = repositorios
    const { id } = await registros.criar(perfilId, conversa)

    await expect(registros.editar(id, { repliedOn: 'ontem' })).rejects.toThrow(
      'Dados inválidos: repliedOn',
    )
    expect(await registros.versoes(id)).toEqual([])

    const respondida = await registros.editar(id, { repliedOn: '2026-03-07' })
    expect(respondida).toMatchObject({ waiting: false, repliedOn: '2026-03-07' })
    expect(await registros.porId(id)).toEqual(respondida)
    expect(await registros.versoes(id)).toMatchObject([
      { data: { waiting: true, repliedOn: null } },
    ])
  })

  it('editar guarda como estava, com a hora, e a versão mais recente vem primeiro', async () => {
    const { registros } = repositorios
    const original = await registros.criar(perfilId, conversa)

    hora = new Date('2026-03-11T09:00:00.000Z')
    await registros.editar(original.id, { note: 'Perguntei da prova de história.' })
    hora = new Date('2026-03-12T09:00:00.000Z')
    const respondida = await registros.editar(original.id, {
      waiting: false,
      repliedOn: '2026-03-12',
    })

    const { id, profileId: _, createdAt: criadoEm, ...dados } = original
    expect(respondida).toEqual({
      ...original,
      note: 'Perguntei da prova de história.',
      waiting: false,
      repliedOn: '2026-03-12',
    })
    expect(respondida.createdAt).toBe(criadoEm)
    expect(await registros.porId(id)).toEqual(respondida)
    expect(await registros.versoes(id)).toMatchObject([
      {
        changedAt: '2026-03-12T09:00:00.000Z',
        data: { ...dados, note: 'Perguntei da prova de história.' },
      },
      { changedAt: '2026-03-11T09:00:00.000Z', data: dados },
    ])
  })

  it('salvar sem mudar nada não cria versão', async () => {
    const { registros } = repositorios
    const registro = await registros.criar(perfilId, conversa)
    expect(await registros.editar(registro.id, { note: ' Perguntei da prova. ' })).toEqual(registro)
    expect(await registros.versoes(registro.id)).toEqual([])
  })

  it('duas edições ao mesmo tempo guardam as duas versões', async () => {
    const { registros } = repositorios
    const { id } = await registros.criar(perfilId, conversa)
    await Promise.all([
      registros.editar(id, { note: 'Primeira' }),
      registros.editar(id, { note: 'Segunda' }),
    ])
    expect((await registros.porId(id))?.note).toBe('Segunda')
    const notas = (await registros.versoes(id)).map(({ data: dados }) => dados.note)
    expect(notas).toEqual(['Primeira', 'Perguntei da prova.'])
  })

  it.each(['INSERT ON registro_versao', 'UPDATE ON registro'])(
    'se a gravação falhar em %s, não fica nem a edição nem a versão',
    async (momento) => {
      const { registros } = repositorios
      const registro = await registros.criar(perfilId, conversa)
      await conexao.execAsync(
        `CREATE TRIGGER falha AFTER ${momento} BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`,
      )
      await expect(registros.editar(registro.id, { note: 'Outra' })).rejects.toThrow('disco cheio')
      expect(await registros.porId(registro.id)).toEqual(registro)
      expect(await registros.versoes(registro.id)).toEqual([])
    },
  )

  it('uma edição inválida não muda nada', async () => {
    const { registros } = repositorios
    const registro = await registros.criar(perfilId, conversa)
    await expect(registros.editar(registro.id, { date: '2026-02-30' })).rejects.toThrow('date')
    expect(await registros.porId(registro.id)).toEqual(registro)
    expect(await registros.versoes(registro.id)).toEqual([])
  })

  it('apagar leva as versões junto', async () => {
    const { registros } = repositorios
    const { id } = await registros.criar(perfilId, conversa)
    await registros.editar(id, { note: 'Outra' })
    await registros.apagar(id)
    expect(await registros.porId(id)).toBeNull()
    expect(await contar('registro_versao')).toBe(0)
  })

  const retrato = async () => [
    await conexao.getAllAsync('SELECT * FROM registro ORDER BY id', []),
    await conexao.getAllAsync('SELECT * FROM registro_versao ORDER BY rowid', []),
  ]

  it('devolver traz de volta tudo igual, coluna por coluna, com as versões na ordem', async () => {
    const { apoios, registros } = repositorios
    const apoio = await apoios.criar(perfilId, { text: 'Roteiro visual' })
    await registros.criar(perfilId, { type: 'full_day', date: '2026-03-09' })
    const { id } = await registros.criar(perfilId, conversa)
    // As duas no mesmo instante: só a ordem no banco diz qual veio antes.
    await registros.editar(id, { repliedOn: '2026-03-07' })
    await registros.editar(id, { type: 'worked', supportId: apoio.id, note: "a'); --" })
    const antes = await retrato()
    const [registro, versoes] = [await registros.porId(id), await registros.versoes(id)]
    expect(versoes).toHaveLength(2)

    hora = new Date('2026-03-20T09:00:00.000Z')
    const apagado = await registros.apagar(id)
    expect(await contar('registro')).toBe(1)
    await registros.devolver(apagado)

    expect(await retrato()).toEqual(antes)
    expect(await registros.porId(id)).toEqual(registro)
    expect(await registros.versoes(id)).toEqual(versoes)
  })

  it('se devolver falhar no meio, não volta um registro sem histórico, e dá para repetir', async () => {
    const { registros } = repositorios
    const { id } = await registros.criar(perfilId, conversa)
    await registros.editar(id, { note: 'Outra' })
    const antes = await retrato()
    const apagado = await registros.apagar(id)
    await conexao.execAsync(
      "CREATE TRIGGER falha AFTER INSERT ON registro_versao BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
    )
    await expect(registros.devolver(apagado)).rejects.toThrow('disco cheio')
    expect(await registros.porId(id)).toBeNull()

    await conexao.execAsync('DROP TRIGGER falha')
    await registros.devolver(apagado)
    expect(await retrato()).toEqual(antes)
  })

  it('o dia completo que está sendo editado não repete a si mesmo', async () => {
    const { registros } = repositorios
    const { id } = await registros.criar(perfilId, { type: 'full_day', date: '2026-03-09' })
    expect(await registros.temDiaCompleto(perfilId, '2026-03-09')).toBe(true)
    expect(await registros.temDiaCompleto(perfilId, '2026-03-09', id)).toBe(false)
  })
})

describe('rascunho', () => {
  const rascunho = { ...newDraft('chat', '2026-03-06'), note: 'Perguntei da ' }
  const novo: NewEntry = { type: 'chat', date: '2026-03-06', note: 'Perguntei da prova.' }

  it('há um por perfil, e o novo fica no lugar do anterior', async () => {
    const { perfis, rascunhos } = repositorios
    const outro = (await perfis.criar({ ...leo, nickname: 'Bia' })).id
    expect(await rascunhos.ler(perfilId)).toBeNull()

    await rascunhos.guardar(perfilId, rascunho)
    await rascunhos.guardar(perfilId, { ...rascunho, note: 'Perguntei da prova' })
    expect(await rascunhos.ler(perfilId)).toEqual({ ...rascunho, note: 'Perguntei da prova' })
    expect(await contar('rascunho')).toBe(1)
    expect(await rascunhos.ler(outro)).toBeNull()

    await rascunhos.apagar(perfilId)
    await rascunhos.apagar(perfilId)
    expect(await rascunhos.ler(perfilId)).toBeNull()
  })

  it('não aparece no diário', async () => {
    await repositorios.rascunhos.guardar(perfilId, rascunho)
    expect(await repositorios.registros.listar(perfilId)).toEqual([])
  })

  it('sai do banco junto com a chegada do registro, e só quando ele vem do formulário', async () => {
    const { rascunhos, registros } = repositorios
    await rascunhos.guardar(perfilId, rascunho)
    await registros.criar(perfilId, { type: 'full_day', date: '2026-03-06' })
    expect(await rascunhos.ler(perfilId)).toEqual(rascunho)

    await registros.criar(perfilId, novo, { doRascunho: true })
    expect(await rascunhos.ler(perfilId)).toBeNull()
  })

  it.each(['INSERT ON registro', 'DELETE ON rascunho'])(
    'se guardar falhar em %s, o rascunho continua e o diário não muda',
    async (momento) => {
      const { rascunhos, registros } = repositorios
      await rascunhos.guardar(perfilId, rascunho)
      await conexao.execAsync(
        `CREATE TRIGGER falha AFTER ${momento} BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`,
      )
      await expect(registros.criar(perfilId, novo, { doRascunho: true })).rejects.toThrow(
        'disco cheio',
      )
      expect(await rascunhos.ler(perfilId)).toEqual(rascunho)
      expect(await registros.listar(perfilId)).toEqual([])
    },
  )

  it('apagar o perfil leva o rascunho junto', async () => {
    await repositorios.rascunhos.guardar(perfilId, rascunho)
    await conexao.runAsync('DELETE FROM perfil', [])
    expect(await contar('rascunho')).toBe(0)
  })
})

it('avisa quando o item não existe, em vez de fingir que guardou', async () => {
  const { perfis, metas, apoios, registros, revisoes } = repositorios
  const nota = { note: 'Uma frase' }
  await expect(perfis.editar('nenhum', leo)).rejects.toThrow('não existe mais')
  await expect(metas.arquivar('none')).rejects.toThrow('não existe mais')
  await expect(apoios.arquivar('nenhum')).rejects.toThrow('não existe mais')
  await expect(registros.editar('nenhum', nota)).rejects.toThrow('não existe mais')
  await expect(registros.apagar('nenhum')).rejects.toThrow('não existe mais')
  await expect(revisoes.responder('nenhum', '2026-03-10', 'yes')).rejects.toThrow('FOREIGN KEY')
})
