import type { Termos } from '@/domain/localidade'

export const inicio = ({ plano }: Termos) => ({
  titulo: 'Pitoku',
  descricao: `O diário da família para acompanhar o ${plano.sigla}. O app ainda está em construção.`,
})
