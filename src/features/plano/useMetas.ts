import { prepararMeta, type DadosDaMeta, type Meta } from '@/domain/plano'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useListaDoPlano } from './useListaDoPlano'

/** As metas do perfil, com as arquivadas. */
export function useMetas() {
  const { metas: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Meta>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: DadosDaMeta) {
      acrescentar(await repositorio.criar(perfilId, dados))
    },

    async editar(id: string, dados: DadosDaMeta) {
      await repositorio.editar(id, dados)
      trocar(id, prepararMeta(dados))
    },

    /** `false` devolve a meta ao plano. */
    async arquivar(id: string, arquivada = true) {
      await repositorio.arquivar(id, arquivada)
      trocar(id, { arquivada })
    },
  }
}
