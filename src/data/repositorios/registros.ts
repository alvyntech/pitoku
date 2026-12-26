import type { Data } from '@/domain/data'
import {
  mesmosDados,
  mudarRegistro,
  prepararRegistro,
  type DadosDoRegistro,
  type NovoRegistro,
  type Registro,
  type TipoDeRegistro,
  type VersaoDoRegistro,
} from '@/domain/registro'
import { emTransacao, type Conexao, type Valor } from '../banco/conexao'
import { escreverUma, type Origem } from './origem'

export type FiltroDeRegistros = {
  tipo?: TipoDeRegistro
  aguardandoResposta?: boolean
  /** Os dois dias entram no período. */
  de?: Data
  ate?: Data
  /** Só os mais recentes. */
  limite?: number
}

type Linha = Omit<Registro, 'aguardandoResposta'> & { aguardandoResposta: number }

const SELECIONAR = `SELECT id, perfil_id AS perfilId, tipo, data, nota, papel, meio,
  horas_fora AS horasFora, aguardando_resposta AS aguardandoResposta,
  respondida_em AS respondidaEm, apoio_id AS apoioId, criado_em AS criadoEm
  FROM registro`

const daLinha = (linha: Linha): Registro => ({
  ...linha,
  aguardandoResposta: linha.aguardandoResposta === 1,
})

/** Na ordem das colunas em `criar` e em `editar`. */
const valoresDe = (dados: DadosDoRegistro): Valor[] => [
  dados.tipo,
  dados.data,
  dados.nota,
  dados.papel,
  dados.meio,
  dados.horasFora,
  dados.aguardandoResposta ? 1 : 0,
  dados.respondidaEm,
  dados.apoioId,
]

export function repositorioDeRegistros(conexao: Conexao, { novoId, agora }: Origem) {
  async function porId(id: string): Promise<Registro | null> {
    const linha = await conexao.getFirstAsync<Linha>(`${SELECIONAR} WHERE id = ?`, [id])
    return linha && daLinha(linha)
  }

  return {
    porId,

    /** Do mais recente para o mais antigo. */
    async listar(perfilId: string, filtro: FiltroDeRegistros = {}): Promise<Registro[]> {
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

    async temDiaCompleto(perfilId: string, data: Data): Promise<boolean> {
      const linha = await conexao.getFirstAsync(
        "SELECT 1 FROM registro WHERE perfil_id = ? AND tipo = 'dia_completo' AND data = ?",
        [perfilId, data],
      )
      return linha !== null
    },

    /**
     * Com `doRascunho`, o rascunho sai do banco na mesma transação. Se o app fechar no meio, fica um
     * ou outro, e nunca os dois.
     */
    async criar(
      perfilId: string,
      novo: NovoRegistro,
      { doRascunho = false } = {},
    ): Promise<Registro> {
      const dados = prepararRegistro(novo)
      const registro = { id: novoId(), perfilId, ...dados, criadoEm: agora().toISOString() }
      await escreverUma(
        conexao,
        `INSERT INTO registro (tipo, data, nota, papel, meio, horas_fora, aguardando_resposta,
           respondida_em, apoio_id, id, perfil_id, criado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...valoresDe(dados), registro.id, perfilId, registro.criadoEm],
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
    editar: (id: string, mudancas: Partial<DadosDoRegistro>): Promise<Registro> =>
      emTransacao(conexao, async () => {
        const registro = await porId(id)
        if (!registro) throw new Error('Nada foi guardado: o registro não existe mais')

        const { id: _, perfilId, criadoEm, ...antes } = registro
        const depois = mudarRegistro(antes, mudancas)
        if (mesmosDados(antes, depois)) return registro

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
        return { id, perfilId, ...depois, criadoEm }
      }),

    /** As versões anteriores, da mais recente para a mais antiga. */
    async versoes(id: string): Promise<VersaoDoRegistro[]> {
      const linhas = await conexao.getAllAsync<{
        id: string
        conteudo: string
        alteradoEm: string
      }>(
        `SELECT id, conteudo, alterado_em AS alteradoEm
         FROM registro_versao WHERE registro_id = ? ORDER BY alterado_em DESC, rowid DESC`,
        [id],
      )
      return linhas.map(({ conteudo, ...versao }) => ({
        ...versao,
        dados: JSON.parse(conteudo) as DadosDoRegistro,
      }))
    },

    /** Apaga o registro e as versões anteriores dele. */
    apagar: (id: string): Promise<void> =>
      escreverUma(conexao, 'DELETE FROM registro WHERE id = ?', [id]),
  }
}
