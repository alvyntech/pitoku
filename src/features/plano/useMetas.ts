import { useEffect, useState } from 'react'

import { prepararMeta, type DadosDaMeta, type Meta } from '@/domain/plano'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/**
 * As metas do perfil. Cada ação guarda no banco e só então muda a lista, sem ler tudo de novo: uma
 * leitura que falhasse depois de guardar pareceria um erro ao guardar, e tentar de novo duplicaria.
 */
export function useMetas() {
  const { id: perfilId } = usePerfil()
  const { metas: repositorio } = useRepositorios()
  const [metas, setMetas] = useState<Meta[] | 'falha' | null>(null)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let montado = true
    repositorio.listar(perfilId).then(
      (lista) => montado && setMetas(lista),
      () => montado && setMetas('falha'),
    )
    return () => {
      montado = false
    }
  }, [repositorio, perfilId, tentativa])

  const mudar = (mudanca: (lista: Meta[]) => Meta[]) =>
    setMetas((atual) => (Array.isArray(atual) ? mudanca(atual) : atual))

  const trocar = (id: string, novo: Partial<Meta>) =>
    mudar((lista) => lista.map((meta) => (meta.id === id ? { ...meta, ...novo } : meta)))

  return {
    /** Nulo enquanto lê. */
    metas,
    lerDeNovo: () => setTentativa((anterior) => anterior + 1),

    async criar(dados: DadosDaMeta) {
      const meta = await repositorio.criar(perfilId, dados)
      mudar((lista) => [...lista, meta])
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
