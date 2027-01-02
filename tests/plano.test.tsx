import { act } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import type { Conexao } from '@/data/database/connection'
import { conexaoDeTeste } from '@/data/database/test-connection'
import { migrar } from '@/data/database/migrate'
import { PortaDoBanco } from '@/features/banco/PortaDoBanco'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { PortaDoPerfil } from '@/features/perfil/PortaDoPerfil'
import { TelaPlano } from '@/features/plano/TelaPlano'
import { sistema } from './apoio/react-native'
import { achar, renderizar, textoDe, tocar, todos } from './apoio/renderizar'

// A tela sobre um SQLite de verdade. Só a abertura cifrada e a navegação são de mentira.
const aparelho = vi.hoisted(() => ({ banco: undefined as unknown }))
let ultimoId = 0
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++ultimoId}` }))
vi.mock('@/data/database/database', () => ({
  abrirBanco: async () => ({ tipo: 'aberto', banco: aparelho.banco }),
}))
const navigate = vi.hoisted(() => vi.fn())
vi.mock('expo-router', () => ({ useRouter: () => ({ navigate }), usePreventRemove: () => {} }))

const PERGUNTA = 'Como vamos saber que esta meta foi alcançada?'
const TEXTO = 'O que queremos alcançar?'
const APOIO = 'Qual apoio foi combinado?'
const CRITERIO = 'Como saber se a meta foi alcançada?'
let conexao: Conexao

beforeEach(async () => {
  conexao = conexaoDeTeste()
  await migrar(conexao)
  await conexao.runAsync(
    "INSERT INTO perfil (id, apelido, ano_escolar, localidade, criado_em) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  aparelho.banco = conexao
  sistema.alertas = []
  sistema.focos = []
  sistema.anuncios = []
})

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))

async function abrir() {
  const tela = await renderizar(
    <LocalidadeProvider>
      <PortaDoBanco>
        <PortaDoPerfil>
          <TelaPlano />
        </PortaDoPerfil>
      </PortaDoBanco>
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}

const botao = async (tela: TestInstance, rotulo: string) => {
  await tocar(tela, 'Pressable', rotulo)
  await esperar()
}

const escrever = (tela: TestInstance, campo: string, texto: string) =>
  act(async () =>
    (achar(tela, 'TextInput', campo).props.onChangeText as (valor: string) => void)(texto),
  )

async function adicionar(tela: TestInstance, texto: string, criterio = '') {
  await botao(tela, 'Adicionar meta')
  await escrever(tela, TEXTO, texto)
  await escrever(tela, CRITERIO, criterio)
  await botao(tela, 'Guardar meta')
}

const perguntas = (tela: TestInstance) =>
  todos(tela, 'Text').filter((no) => textoDe(no) === PERGUNTA).length
const guardadas = () =>
  conexao.getAllAsync('SELECT texto, criterio, arquivada FROM meta ORDER BY rowid', [])
const falharEm = (momento: string) =>
  conexao.execAsync(
    `CREATE TRIGGER falha BEFORE ${momento} ON meta BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`,
  )

it('toda meta ativa sem critério mostra a pergunta, e a quarta meta não é barrada', async () => {
  const tela = await abrir()
  expect(textoDe(tela)).toContain('Duas ou três já bastam')
  expect(perguntas(tela)).toBe(0)

  await adicionar(tela, ' Participar em grupo ')
  await adicionar(tela, 'Começar a tarefa', 'Em 3 de 5 atividades')
  await adicionar(tela, 'Pedir uma pausa', '   ')
  await adicionar(tela, 'Guardar o material')

  expect(todos(tela, 'Modal')).toEqual([])
  expect(perguntas(tela)).toBe(3)
  expect(todos(tela, 'Text').filter((no) => textoDe(no) === 'Em aberto')).toHaveLength(3)
  achar(tela, 'Text', 'Em 3 de 5 atividades')
  expect(await guardadas()).toEqual([
    { texto: 'Participar em grupo', criterio: null, arquivada: 0 },
    { texto: 'Começar a tarefa', criterio: 'Em 3 de 5 atividades', arquivada: 0 },
    { texto: 'Pedir uma pausa', criterio: null, arquivada: 0 },
    { texto: 'Guardar o material', criterio: null, arquivada: 0 },
  ])
  expect(perguntas(await abrir())).toBe(3)
})

it('preencher o critério retira a pergunta, e apagar o critério a traz de volta', async () => {
  const tela = await abrir()
  await adicionar(tela, 'Participar em grupo')
  expect(perguntas(tela)).toBe(1)

  await botao(tela, 'Editar: Participar em grupo')
  expect(achar(tela, 'TextInput', TEXTO).props.value).toBe('Participar em grupo')
  await escrever(tela, CRITERIO, 'Em 3 de 5 conversas')
  await botao(tela, 'Guardar meta')
  expect(perguntas(tela)).toBe(0)
  achar(tela, 'Text', 'Em 3 de 5 conversas')
  expect(await guardadas()).toMatchObject([{ criterio: 'Em 3 de 5 conversas' }])

  await botao(tela, 'Editar: Participar em grupo')
  await escrever(tela, CRITERIO, '')
  await botao(tela, 'Guardar meta')
  expect(perguntas(tela)).toBe(1)
  expect(await guardadas()).toMatchObject([{ criterio: null }])
})

it('arquivar tira a meta e a pergunta do plano, e Desfazer devolve', async () => {
  const tela = await abrir()
  await adicionar(tela, 'Participar em grupo')
  await botao(tela, 'Arquivar: Participar em grupo')

  expect(textoDe(tela)).toContain('Meta arquivada.')
  expect(textoDe(tela)).not.toContain('Participar em grupo')
  expect(perguntas(tela)).toBe(0)
  expect(await guardadas()).toMatchObject([{ arquivada: 1 }])

  await botao(tela, 'Desfazer')
  expect(textoDe(tela)).not.toContain('Meta arquivada.')
  expect(perguntas(tela)).toBe(1)
  expect(await guardadas()).toMatchObject([{ arquivada: 0 }])
})

it('mostra as arquivadas sem a pergunta e deixa devolver ao plano', async () => {
  const antes = await abrir()
  await adicionar(antes, 'Participar em grupo')
  await botao(antes, 'Arquivar: Participar em grupo')

  const tela = await abrir()
  await botao(tela, 'Ver 1 meta arquivada')
  achar(tela, 'Text', 'Participar em grupo')
  expect(perguntas(tela)).toBe(0)

  await botao(tela, 'Devolver ao plano: Participar em grupo')
  expect(perguntas(tela)).toBe(1)
  expect(await guardadas()).toMatchObject([{ arquivada: 0 }])
})

it('arquivar duas seguidas anuncia as duas', async () => {
  const tela = await abrir()
  await adicionar(tela, 'Participar em grupo')
  await adicionar(tela, 'Pedir uma pausa')
  await botao(tela, 'Arquivar: Participar em grupo')
  await botao(tela, 'Arquivar: Pedir uma pausa')
  expect(sistema.anuncios).toEqual(['Meta arquivada.', 'Meta arquivada.'])
})

it('sem texto, diz o que falta, leva o foco ao campo e não guarda', async () => {
  const tela = await abrir()
  await adicionar(tela, '  ', 'Em 3 de 5 vezes')
  expect(textoDe(tela)).toContain('Escreva uma frase para guardar a meta.')
  expect(sistema.focos).toEqual([TEXTO])
  expect(await guardadas()).toEqual([])
})

it('fechar a folha com texto pergunta antes; sem mudança, fecha direto', async () => {
  const tela = await abrir()
  await botao(tela, 'Adicionar meta')
  await botao(tela, 'Fechar')
  expect(todos(tela, 'Modal')).toEqual([])
  expect(sistema.alertas).toEqual([])

  await botao(tela, 'Adicionar meta')
  await escrever(tela, TEXTO, 'Participar em grupo')
  await botao(tela, 'Fechar')
  expect(achar(tela, 'TextInput', TEXTO).props.value).toBe('Participar em grupo')
  const sair = sistema.alertas[0]!.botoes.find(({ text }) => text === 'Sair sem guardar')
  await act(async () => sair!.onPress!())
  expect(todos(tela, 'Modal')).toEqual([])
  expect(await guardadas()).toEqual([])
})

it('se não conseguir guardar, mantém o texto; tentar de novo guarda uma vez só', async () => {
  const tela = await abrir()
  await falharEm('INSERT')
  await adicionar(tela, 'Participar em grupo')
  expect(textoDe(tela)).toContain('Não foi possível guardar agora.')
  expect(achar(tela, 'TextInput', TEXTO).props.value).toBe('Participar em grupo')

  await conexao.execAsync('DROP TRIGGER falha')
  await botao(tela, 'Guardar meta')
  expect(todos(tela, 'Modal')).toEqual([])
  expect(await guardadas()).toHaveLength(1)
})

it('se não conseguir arquivar, avisa e a meta continua no plano', async () => {
  const tela = await abrir()
  await adicionar(tela, 'Participar em grupo')
  await falharEm('UPDATE')
  await botao(tela, 'Arquivar: Participar em grupo')
  expect(textoDe(tela)).toContain('Não foi possível guardar agora. Tente de novo.')
  expect(perguntas(tela)).toBe(1)
})

it.each(['criar', 'editar'])(
  'o aviso de que não arquivou sai depois de %s uma meta',
  async (acao) => {
    const tela = await abrir()
    await adicionar(tela, 'Participar em grupo')
    await falharEm('UPDATE')
    await botao(tela, 'Arquivar: Participar em grupo')
    expect(textoDe(tela)).toContain('Não foi possível guardar agora.')

    await conexao.execAsync('DROP TRIGGER falha')
    if (acao === 'criar') {
      await adicionar(tela, 'Pedir uma pausa')
    } else {
      await botao(tela, 'Editar: Participar em grupo')
      await escrever(tela, CRITERIO, 'Em 3 de 5 conversas')
      await botao(tela, 'Guardar meta')
    }
    expect(todos(tela, 'Modal')).toEqual([])
    expect(textoDe(tela)).not.toContain('Não foi possível guardar agora.')
  },
)

it('guardar pela folha não tira o Desfazer de outra meta', async () => {
  const tela = await abrir()
  await adicionar(tela, 'Participar em grupo')
  await botao(tela, 'Arquivar: Participar em grupo')
  await adicionar(tela, 'Pedir uma pausa')
  await botao(tela, 'Desfazer')
  expect(await guardadas()).toMatchObject([{ arquivada: 0 }, { arquivada: 0 }])
})

it('se não conseguir ler as metas, avisa e deixa tentar de novo', async () => {
  let falhar = true
  aparelho.banco = {
    ...conexao,
    getAllAsync: async (...consulta: Parameters<Conexao['getAllAsync']>) => {
      if (falhar) throw new Error('leitura falhou')
      return conexao.getAllAsync(...consulta)
    },
  }
  const tela = await abrir()
  expect(textoDe(tela)).toContain('Não foi possível mostrar as metas agora.')
  expect(() => achar(tela, 'Pressable', 'Adicionar meta')).toThrow()

  falhar = false
  await botao(tela, 'Tentar de novo')
  achar(tela, 'Pressable', 'Adicionar meta')
})

const apoiosGuardados = () =>
  conexao.getAllAsync('SELECT texto, arquivado FROM apoio ORDER BY rowid', [])

async function adicionarApoio(tela: TestInstance, texto: string) {
  await botao(tela, 'Adicionar apoio')
  await escrever(tela, APOIO, texto)
  await botao(tela, 'Guardar apoio')
}

it('explica o que é um apoio e cria um só com o nome', async () => {
  const tela = await abrir()
  expect(textoDe(tela)).toContain('Um apoio é um ajuste combinado com a escola')
  expect(textoDe(tela)).toContain('Copie os do PEI')

  await botao(tela, 'Adicionar apoio')
  expect(todos(tela, 'TextInput')).toHaveLength(1)
  await escrever(tela, APOIO, ' Prova em sala separada ')
  await botao(tela, 'Guardar apoio')

  expect(todos(tela, 'Modal')).toEqual([])
  expect(await apoiosGuardados()).toEqual([{ texto: 'Prova em sala separada', arquivado: 0 }])
  achar(await abrir(), 'Text', 'Prova em sala separada')
})

it('edita um apoio, sem oferecer exemplos', async () => {
  const tela = await abrir()
  await adicionarApoio(tela, 'Tempo extra')
  await botao(tela, 'Editar: Tempo extra')
  expect(achar(tela, 'TextInput', APOIO).props.value).toBe('Tempo extra')
  await escrever(tela, APOIO, '')
  expect(textoDe(tela)).not.toContain('comece por um exemplo')
  await escrever(tela, APOIO, 'Tempo extra na prova')
  await botao(tela, 'Guardar apoio')
  achar(tela, 'Text', 'Tempo extra na prova')
  expect(await apoiosGuardados()).toEqual([{ texto: 'Tempo extra na prova', arquivado: 0 }])
})

it('arquivar tira o apoio do plano, e Desfazer ou Devolver o traz de volta', async () => {
  const tela = await abrir()
  await adicionarApoio(tela, 'Tempo extra')
  await botao(tela, 'Arquivar: Tempo extra')
  expect(textoDe(tela)).toContain('Apoio arquivado.')
  expect(textoDe(tela)).not.toContain('Tempo extra')
  expect(await apoiosGuardados()).toMatchObject([{ arquivado: 1 }])
  await botao(tela, 'Desfazer')
  expect(await apoiosGuardados()).toMatchObject([{ arquivado: 0 }])

  await botao(tela, 'Arquivar: Tempo extra')
  await botao(tela, 'Ver 1 apoio arquivado')
  await botao(tela, 'Devolver ao plano: Tempo extra')
  achar(tela, 'Pressable', 'Arquivar: Tempo extra')
  expect(await apoiosGuardados()).toMatchObject([{ arquivado: 0 }])
})

it('um exemplo só preenche o campo: nada é guardado sem a pessoa pedir', async () => {
  const exemplo = 'Pausa em local tranquilo'
  const tela = await abrir()
  await botao(tela, 'Adicionar apoio')
  await botao(tela, 'Guardar apoio')
  expect(textoDe(tela)).toContain('Escreva uma frase para guardar o apoio.')

  await botao(tela, exemplo)
  expect(textoDe(tela)).not.toContain('Escreva uma frase para guardar o apoio.')
  expect(achar(tela, 'TextInput', APOIO).props.value).toBe(exemplo)
  expect(await apoiosGuardados()).toEqual([])

  await botao(tela, 'Guardar apoio')
  expect(await apoiosGuardados()).toEqual([{ texto: exemplo, arquivado: 0 }])

  await botao(tela, 'Adicionar apoio')
  expect(() => achar(tela, 'Pressable', exemplo)).toThrow()
  achar(tela, 'Pressable', 'Tempo extra para as tarefas')
})

it('os exemplos somem quando a pessoa escreve, para um toque não apagar a frase', async () => {
  const tela = await abrir()
  await botao(tela, 'Adicionar apoio')
  await escrever(tela, APOIO, 'Prova em sala separada')
  expect(() => achar(tela, 'Pressable', 'Pausa em local tranquilo')).toThrow()
  await escrever(tela, APOIO, '')
  achar(tela, 'Pressable', 'Pausa em local tranquilo')
})

it('com algum apoio, mesmo arquivado, abre a revisão da semana', async () => {
  const tela = await abrir()
  expect(() => achar(tela, 'Pressable', 'Revisar apoios')).toThrow()
  await adicionarApoio(tela, 'Tempo extra')
  await botao(tela, 'Revisar apoios')
  expect(navigate).toHaveBeenLastCalledWith('/apoios-da-semana')
  await botao(tela, 'Arquivar: Tempo extra')
  achar(tela, 'Pressable', 'Revisar apoios')
})
