import { DadosInvalidos } from './invalid-data'
import { textoObrigatorio } from './text'

/** Só o que a família precisa para reconhecer o diário. Nome completo e nascimento não entram. */
export type DadosDoPerfil = {
  apelido: string
  /** A posição em `anosEscolares` da localidade, e não o texto. */
  anoEscolar: number
  /** O `codigo` da localidade. */
  localidade: string
}

export type Perfil = DadosDoPerfil & { id: string }

export function prepararPerfil(dados: DadosDoPerfil): DadosDoPerfil {
  const { anoEscolar } = dados
  if (!Number.isInteger(anoEscolar) || anoEscolar < 0) throw new DadosInvalidos('anoEscolar')
  return {
    apelido: textoObrigatorio(dados.apelido, 'apelido'),
    anoEscolar,
    localidade: textoObrigatorio(dados.localidade, 'localidade'),
  }
}
