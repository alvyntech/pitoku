import type { Terms } from '@/domain/region'

export const boasVindas = ({ plan: plano }: Terms) => ({
  titulo: 'Cada dia conta.',
  descricao:
    'Guarde o que aconteceu na escola e o que ajudou. Para começar, basta um apelido e o ano escolar.',
  apelido: 'Apelido',
  exemploDeApelido: 'Ex.: Léo',
  ajudaDoApelido: 'Sem nome completo nem diagnóstico.',
  faltaApelido: 'Escreva um apelido para começar.',
  anoEscolar: 'Ano escolar',
  escolherAno: 'Escolher o ano escolar',
  anoEscolhido: (ano: string) => `Ano escolar: ${ano}`,
  perguntaDoAno: 'Em que ano está agora?',
  avisos: {
    aparelho: 'Os registros ficam só neste aparelho, sem conta. A escola não vê o diário.',
    limites:
      'O Pitoku ajuda a família a se organizar. Não substitui a escola, a equipe clínica nem orientação jurídica.',
    plano: `As metas e os apoios do ${plano.acronym} podem ficar para depois, na aba Plano escolar.`,
  },
  abrir: 'Abrir diário',
  abrindo: 'Abrindo…',
  trazerCopia: 'Já tenho uma cópia',
  naoGuardou: 'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
})
