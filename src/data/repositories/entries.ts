import type { IsoDate } from '@/domain/date'
import {
  sameData,
  changeEntry,
  prepareEntry,
  type EntryData,
  type NewEntry,
  type Entry,
  type EntryType,
  type EntryVersion,
} from '@/domain/entry'
import { emTransacao, type Conexao, type Valor } from '../database/connection'
import { escreverUma, type Origem } from './runtime'

export type FiltroDeRegistros = {
  tipo?: EntryType
  aguardandoResposta?: boolean
  /** Os dois dias entram no período. */
  de?: IsoDate
  ate?: IsoDate
  /** Só os mais recentes. */
  limite?: number
}

/**
 * O que saiu do banco ao apagar: o registro e as versões, coluna por coluna. Existe só na memória,
 * para o Desfazer. Quem recebe não lê nem muda: devolve inteiro a `devolver`, ou esquece.
 */
export type RegistroApagado = {
  readonly registro: Record<string, Valor>
  readonly versoes: readonly Record<string, Valor>[]
}

type Linha = Omit<Entry, 'waiting'> & { waiting: number }

const SELECIONAR = `SELECT id, perfil_id AS profileId, tipo AS type, data AS date, nota AS note, papel AS role, meio AS channel,
  horas_fora AS hoursOut, aguardando_resposta AS waiting,
  respondida_em AS repliedOn, apoio_id AS supportId, criado_em AS createdAt
  FROM registro`

const daLinha = (linha: Linha): Entry => ({
  ...linha,
  waiting: linha.waiting === 1,
})

/** Na ordem das colunas em `criar` e em `edit`. */
const valoresDe = (dados: EntryData): Valor[] => [
  dados.type,
  dados.date,
  dados.note,
  dados.role,
  dados.channel,
  dados.hoursOut,
  dados.waiting ? 1 : 0,
  dados.repliedOn,
  dados.supportId,
]

/** Os nomes das colunas vêm do próprio banco, e nunca de fora. */
const inserir = (conexao: Conexao, tabela: string, linha: Record<string, Valor>) => {
  const colunas = Object.keys(linha)
  return conexao.runAsync(
    `INSERT INTO ${tabela} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')})`,
    Object.values(linha),
  )
}

export function repositorioDeRegistros(conexao: Conexao, { novoId, agora }: Origem) {
  async function porId(id: string): Promise<Entry | null> {
    const linha = await conexao.getFirstAsync<Linha>(`${SELECIONAR} WHERE id = ?`, [id])
    return linha && daLinha(linha)
  }

  return {
    porId,

    /** Do mais recente para o mais antigo. */
    async listar(perfilId: string, filtro: FiltroDeRegistros = {}): Promise<Entry[]> {
      const condicoes = ['perfil_id = ?']
      const valores: Valor[] = [perfilId]
      const filtrar = (condicao: string, valor: Valor | undefined) => {
        if (valor === undefined) return
        condicoes.push(condicao)
        valores.push(valor)
      }
      filtrar('tipo = ?', filtro.tipo)
      filtrar(
        'aguardando_resposta = ?',
        filtro.aguardandoResposta === undefined ? undefined : Number(filtro.aguardandoResposta),
      )
      filtrar('data >= ?', filtro.de)
      filtrar('data <= ?', filtro.ate)

      // No SQLite, um limite negativo é o mesmo que nenhum.
      const linhas = await conexao.getAllAsync<Linha>(
        `${SELECIONAR} WHERE ${condicoes.join(' AND ')}
         ORDER BY data DESC, criado_em DESC, rowid DESC LIMIT ?`,
        [...valores, filtro.limite ?? -1],
      )
      return linhas.map(daLinha)
    },

    /** `foraEste` é o registro que está sendo editado: ele não repete a si mesmo. */
    async temDiaCompleto(perfilId: string, data: IsoDate, foraEste = ''): Promise<boolean> {
      const linha = await conexao.getFirstAsync(
        `SELECT 1 FROM registro
         WHERE perfil_id = ? AND tipo = 'full_day' AND data = ? AND id <> ?`,
        [perfilId, data, foraEste],
      )
      return linha !== null
    },

    /**
     * Com `doRascunho`, o rascunho sai do banco na mesma transação. Se o app fechar no meio, fica um
     * ou outro, e nunca os dois.
     */
    async criar(perfilId: string, novo: NewEntry, { doRascunho = false } = {}): Promise<Entry> {
      const dados = prepareEntry(novo)
      const registro = {
        id: novoId(),
        profileId: perfilId,
        ...dados,
        createdAt: agora().toISOString(),
      }
      await escreverUma(
        conexao,
        `INSERT INTO registro (tipo, data, nota, papel, meio, horas_fora, aguardando_resposta,
           respondida_em, apoio_id, id, perfil_id, criado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...valoresDe(dados), registro.id, perfilId, registro.createdAt],
        async () => {
          if (doRascunho)
            await conexao.runAsync('DELETE FROM rascunho WHERE perfil_id = ?', [perfilId])
        },
      )
      return registro
    },

    /**
     * Muda os campos recebidos e guarda como o registro estava, na mesma transação. Se nada mudou,
     * não cria versão. Marcar uma conversa como respondida também é uma edição.
     */
    editar: (id: string, mudancas: Partial<EntryData>): Promise<Entry> =>
      emTransacao(conexao, async () => {
        const registro = await porId(id)
        if (!registro) throw new Error('Nada foi guardado: o registro não existe mais')

        const { id: _, profileId: perfilId, createdAt: criadoEm, ...antes } = registro
        const depois = changeEntry(antes, mudancas)
        if (sameData(antes, depois)) return registro

        await conexao.runAsync(
          `INSERT INTO registro_versao (id, registro_id, conteudo, alterado_em)
           VALUES (?, ?, ?, ?)`,
          [novoId(), id, JSON.stringify(antes), agora().toISOString()],
        )
        await conexao.runAsync(
          `UPDATE registro SET tipo = ?, data = ?, nota = ?, papel = ?, meio = ?, horas_fora = ?,
             aguardando_resposta = ?, respondida_em = ?, apoio_id = ?
           WHERE id = ?`,
          [...valoresDe(depois), id],
        )
        return { id, profileId: perfilId, ...depois, createdAt: criadoEm }
      }),

    /** As versões anteriores, da mais recente para a mais antiga. */
    async versoes(id: string): Promise<EntryVersion[]> {
      const linhas = await conexao.getAllAsync<{
        id: string
        conteudo: string
        changedAt: string
      }>(
        `SELECT id, conteudo, alterado_em AS changedAt
         FROM registro_versao WHERE registro_id = ? ORDER BY alterado_em DESC, rowid DESC`,
        [id],
      )
      return linhas.map(({ conteudo, ...versao }) => ({
        ...versao,
        data: JSON.parse(conteudo) as EntryData,
      }))
    },

    /**
     * Apaga na hora o registro e as versões anteriores dele. O que saiu volta para quem chamou, que
     * pode passar a `devolver`. No banco não fica nada, nem marcado como apagado.
     */
    apagar: (id: string): Promise<RegistroApagado> =>
      emTransacao(conexao, async () => {
        const registro = await conexao.getFirstAsync<Record<string, Valor>>(
          'SELECT * FROM registro WHERE id = ?',
          [id],
        )
        if (!registro) throw new Error('Nada foi apagado: o registro não existe mais')
        const versoes = await conexao.getAllAsync<Record<string, Valor>>(
          'SELECT * FROM registro_versao WHERE registro_id = ? ORDER BY rowid',
          [id],
        )
        // As versões saem junto, pela ligação entre as tabelas.
        await conexao.runAsync('DELETE FROM registro WHERE id = ?', [id])
        return { registro, versoes }
      }),

    /** Desfaz `apagar`: o registro volta com o mesmo id, a mesma hora e as mesmas versões. */
    devolver: ({ registro, versoes }: RegistroApagado): Promise<void> =>
      emTransacao(conexao, async () => {
        await inserir(conexao, 'registro', registro)
        for (const versao of versoes) await inserir(conexao, 'registro_versao', versao)
      }),
  }
}
