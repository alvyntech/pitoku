import type { Termos } from '@/domain/localidade'

export const hoje = ({ plano }: Termos) => ({
  titulo: 'Hoje',
  descricao: `O diário da família para acompanhar o ${plano.sigla}. Aqui vão ficar os seis tipos de registro e os últimos dias anotados.`,
})
