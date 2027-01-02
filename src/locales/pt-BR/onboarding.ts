import type { Terms } from '@/domain/region'

export const onboarding = ({ plan }: Terms) => ({
  title: 'Cada dia conta.',
  description:
    'Guarde o que aconteceu na escola e o que ajudou. Para começar, basta um apelido e o ano escolar.',
  nickname: 'Apelido',
  nicknameExample: 'Ex.: Léo',
  nicknameHelp: 'Sem nome completo nem diagnóstico.',
  nicknameMissing: 'Escreva um apelido para começar.',
  grade: 'Ano escolar',
  selectGrade: 'Escolher o ano escolar',
  selectedGrade: (grade: string) => `Ano escolar: ${grade}`,
  gradeQuestion: 'Em que ano está agora?',
  notices: {
    device: 'Os registros ficam só neste aparelho, sem conta. A escola não vê o diário.',
    limits:
      'O Pitoku ajuda a família a se organizar. Não substitui a escola, a equipe clínica nem orientação jurídica.',
    plan: `As metas e os apoios do ${plan.acronym} podem ficar para depois, na aba Plano escolar.`,
  },
  open: 'Abrir diário',
  opening: 'Abrindo…',
  restoreBackup: 'Já tenho uma cópia',
  saveFailed: 'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
})
