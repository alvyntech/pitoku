import type { Source, Region } from '@/domain/region'

// Before changing a text or a date, read “Conferir as fontes” in the README of this folder.

const ordinance421: Source = {
  name: 'Portaria MEC nº 421, de 2026, com a mudança da Portaria nº 550',
  url: 'https://mecnormas.mec.gov.br/pesquisa/detalhar/11240',
  readOn: '2026-12-26',
}

const decree12686: Source = {
  name: 'Decreto nº 12.686, de 2025, com as mudanças do Decreto nº 12.773',
  url: 'https://www2.camara.leg.br/legin/fed/decret/2025/decreto-12686-20-outubro-2025-798166-normaatualizada-pe.html',
  readOn: '2026-12-26',
}

const falaBr: Source = {
  name: 'Fala.BR, na página de Acesso à Informação',
  url: 'https://www.gov.br/acessoainformacao/pt-br/falabr/visao-geral',
  readOn: '2026-12-26',
}

const eca: Source = {
  name: 'Estatuto da Criança e do Adolescente, Lei nº 8.069, de 1990',
  url: 'https://www2.camara.leg.br/legin/fed/lei/1990/lei-8069-13-julho-1990-372211-normaatualizada-pl.html',
  readOn: '2026-12-26',
}

const disque100: Source = {
  name: 'Ouvidoria Nacional de Direitos Humanos',
  url: 'https://www.gov.br/mdh/pt-br/ondh',
  readOn: '2026-12-26',
}

export const br: Region = {
  code: 'br',
  place: 'Brasil',
  terms: {
    plan: { acronym: 'PEI', name: 'Plano Educacional Individualizado' },
    planLabel: 'PEI / PAEE',
    specialistTeacher: 'Professor(a) do AEE',
    supportStaff: 'Profissional de apoio',
  },
  grades: [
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
  help: {
    terms: [
      {
        acronym: 'PEI',
        name: 'Plano Educacional Individualizado',
        explanation:
          'Mostra como a aula, os materiais e as avaliações ficam acessíveis para o estudante. Também guarda os retornos dados à família. É revisto todo ano.',
        source: ordinance421,
        excerpt: 'arts. 7º e 11',
      },
      {
        acronym: 'PAEE',
        name: 'Plano de Atendimento Educacional Especializado',
        explanation:
          'Registra o estudo de caso e os recursos que ajudam o estudante. Também diz se há necessidade de profissional de apoio. É revisto todo ano. A rede de ensino pode juntar o PAEE e o PEI em um documento só.',
        source: ordinance421,
        excerpt: 'arts. 7º e 10',
      },
      {
        acronym: 'AEE',
        name: 'Atendimento Educacional Especializado',
        explanation:
          'Atividade pedagógica que complementa as aulas de estudantes com deficiência e autistas, e suplementa as de quem tem altas habilidades ou superdotação. Não substitui a classe comum e não depende de laudo.',
        source: decree12686,
        excerpt: 'arts. 5º, 8º e 11',
      },
      {
        name: 'Estudo de caso',
        explanation:
          'O primeiro passo, antes do PAEE e do PEI. A escola identifica as barreiras, o que o estudante já faz bem e os apoios de que precisa. O estudante e a família participam.',
        source: decree12686,
        excerpt: 'art. 11',
      },
      {
        acronym: 'SRM',
        name: 'Sala de Recursos Multifuncionais',
        explanation: 'Um dos espaços em que o AEE pode acontecer.',
        source: ordinance421,
        excerpt: 'art. 7º',
      },
      {
        name: 'Profissional de apoio escolar',
        explanation:
          'Apoia a locomoção, a higiene, a alimentação, a comunicação e a interação do estudante na escola. A necessidade é definida no estudo de caso e não depende de laudo.',
        source: decree12686,
        excerpt: 'art. 14',
      },
      {
        acronym: 'PNEEI',
        name: 'Política Nacional de Educação Especial Inclusiva',
        explanation: 'A política que organiza tudo isso no país. Foi criada em outubro de 2025.',
        source: decree12686,
        excerpt: 'art. 1º',
      },
    ],
    services: [
      {
        name: 'Fala.BR',
        explanation:
          'Recebe pedidos de informação, sugestões, elogios e reclamações sobre órgãos federais. Alguns estados e municípios também atendem por ele.',
        site: 'https://falabr.cgu.gov.br/web/home',
        source: falaBr,
      },
      {
        name: 'Conselho Tutelar',
        explanation:
          'Órgão da cidade que cuida dos direitos de crianças e adolescentes e também atende e aconselha as famílias. O local e o horário mudam de um município para outro.',
        source: eca,
        excerpt: 'arts. 131, 132, 134 e 136',
      },
      {
        name: 'Disque 100',
        explanation:
          'Canal nacional para situações graves de violação de direitos humanos. Funciona 24 horas, todos os dias. Também atende em Libras, pelo site.',
        contacts: ['Telefone: 100', 'WhatsApp: (61) 99611-0100'],
        site: disque100.url,
        source: disque100,
      },
    ],
    sources: [ordinance421, decree12686, falaBr, eca, disque100],
  },
}
