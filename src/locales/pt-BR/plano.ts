import type { Termos } from '@/domain/localidade'

export const plano = ({ plano: { sigla } }: Termos) => ({
  titulo: 'Plano escolar',
  descricao: `Aqui vão ficar as metas e os apoios do ${sigla}, copiados pela família.`,
})
