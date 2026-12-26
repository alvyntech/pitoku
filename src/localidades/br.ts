import type { Localidade } from '@/domain/localidade'

export const br: Localidade = {
  codigo: 'br',
  lugar: 'Brasil',
  termos: {
    plano: { sigla: 'PEI', nome: 'Plano Educacional Individualizado' },
    rotuloDoPlano: 'PEI / PAEE',
    professorEspecializado: 'Professor(a) do AEE',
    profissionalDeApoio: 'Profissional de apoio',
  },
  anosEscolares: [
    'Educação infantil',
    '1º ano',
    '2º ano',
    '3º ano',
    '4º ano',
    '5º ano',
    '6º ano',
    '7º ano',
    '8º ano',
    '9º ano',
    '1º médio',
    '2º médio',
    '3º médio',
    'Outro',
  ],
  ajuda: {
    siglas: [
      {
        sigla: 'PEI',
        nome: 'Plano Educacional Individualizado',
        explicacao:
          'O plano reúne metas e apoios para o dia a dia na escola. Peça à equipe uma cópia atualizada.',
      },
      {
        sigla: 'PAEE',
        nome: 'Plano de Atendimento Educacional Especializado',
        explicacao: 'Orienta o trabalho na sala de aula comum e no AEE.',
      },
      {
        sigla: 'AEE',
        nome: 'Atendimento Educacional Especializado',
        explicacao: 'O atendimento da educação especial na escola.',
      },
    ],
    fontes: [
      {
        nome: 'Decreto nº 12.686, de 2025, com as mudanças do Decreto nº 12.773',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/D12686.htm',
        consultadaEm: '2026-12-26',
      },
    ],
  },
}
