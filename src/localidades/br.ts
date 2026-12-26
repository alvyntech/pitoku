import type { Fonte, Localidade } from '@/domain/localidade'

// Antes de mudar um texto ou uma data, leia “Conferir as fontes” no README desta pasta.

const portaria421: Fonte = {
  nome: 'Portaria MEC nº 421, de 2026, com a mudança da Portaria nº 550',
  url: 'https://mecnormas.mec.gov.br/pesquisa/detalhar/11240',
  consultadaEm: '2026-12-26',
}

const decreto12686: Fonte = {
  nome: 'Decreto nº 12.686, de 2025, com as mudanças do Decreto nº 12.773',
  url: 'https://www2.camara.leg.br/legin/fed/decret/2025/decreto-12686-20-outubro-2025-798166-normaatualizada-pe.html',
  consultadaEm: '2026-12-26',
}

const falaBr: Fonte = {
  nome: 'Fala.BR, na página de Acesso à Informação',
  url: 'https://www.gov.br/acessoainformacao/pt-br/falabr/visao-geral',
  consultadaEm: '2026-12-26',
}

const eca: Fonte = {
  nome: 'Estatuto da Criança e do Adolescente, Lei nº 8.069, de 1990',
  url: 'https://www2.camara.leg.br/legin/fed/lei/1990/lei-8069-13-julho-1990-372211-normaatualizada-pl.html',
  consultadaEm: '2026-12-26',
}

const disque100: Fonte = {
  nome: 'Ouvidoria Nacional de Direitos Humanos',
  url: 'https://www.gov.br/mdh/pt-br/ondh',
  consultadaEm: '2026-12-26',
}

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
    termos: [
      {
        sigla: 'PEI',
        nome: 'Plano Educacional Individualizado',
        explicacao:
          'Mostra como a aula, os materiais e as avaliações ficam acessíveis para o estudante. Também guarda os retornos dados à família. É revisto todo ano.',
        fonte: portaria421,
        trecho: 'arts. 7º e 11',
      },
      {
        sigla: 'PAEE',
        nome: 'Plano de Atendimento Educacional Especializado',
        explicacao:
          'Registra o estudo de caso e os recursos que ajudam o estudante. Também diz se há necessidade de profissional de apoio. É revisto todo ano. A rede de ensino pode juntar o PAEE e o PEI em um documento só.',
        fonte: portaria421,
        trecho: 'arts. 7º e 10',
      },
      {
        sigla: 'AEE',
        nome: 'Atendimento Educacional Especializado',
        explicacao:
          'Atividade pedagógica que complementa as aulas de estudantes com deficiência e autistas, e suplementa as de quem tem altas habilidades ou superdotação. Não substitui a classe comum e não depende de laudo.',
        fonte: decreto12686,
        trecho: 'arts. 5º, 8º e 11',
      },
      {
        nome: 'Estudo de caso',
        explicacao:
          'O primeiro passo, antes do PAEE e do PEI. A escola identifica as barreiras, o que o estudante já faz bem e os apoios de que precisa. O estudante e a família participam.',
        fonte: decreto12686,
        trecho: 'art. 11',
      },
      {
        sigla: 'SRM',
        nome: 'Sala de Recursos Multifuncionais',
        explicacao: 'Um dos espaços em que o AEE pode acontecer.',
        fonte: portaria421,
        trecho: 'art. 7º',
      },
      {
        nome: 'Profissional de apoio escolar',
        explicacao:
          'Apoia a locomoção, a higiene, a alimentação, a comunicação e a interação do estudante na escola. A necessidade é definida no estudo de caso e não depende de laudo.',
        fonte: decreto12686,
        trecho: 'art. 14',
      },
      {
        sigla: 'PNEEI',
        nome: 'Política Nacional de Educação Especial Inclusiva',
        explicacao: 'A política que organiza tudo isso no país. Foi criada em outubro de 2025.',
        fonte: decreto12686,
        trecho: 'art. 1º',
      },
    ],
    canais: [
      {
        nome: 'Fala.BR',
        explicacao:
          'Recebe pedidos de informação, sugestões, elogios e reclamações sobre órgãos federais. Alguns estados e municípios também atendem por ele.',
        site: 'https://falabr.cgu.gov.br/web/home',
        fonte: falaBr,
      },
      {
        nome: 'Conselho Tutelar',
        explicacao:
          'Órgão da cidade que cuida dos direitos de crianças e adolescentes e também atende e aconselha as famílias. O local e o horário mudam de um município para outro.',
        fonte: eca,
        trecho: 'arts. 131, 132, 134 e 136',
      },
      {
        nome: 'Disque 100',
        explicacao:
          'Canal nacional para situações graves de violação de direitos humanos. Funciona 24 horas, todos os dias. Também atende em Libras, pelo site.',
        contatos: ['Telefone: 100', 'WhatsApp: (61) 99611-0100'],
        site: disque100.url,
        fonte: disque100,
      },
    ],
    fontes: [portaria421, decreto12686, falaBr, eca, disque100],
  },
}
