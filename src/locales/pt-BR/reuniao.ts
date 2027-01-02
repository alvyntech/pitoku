import type { PeriodPreset } from '@/domain/period'
import type { OptionalSection } from '@/domain/summary'

const itens = (n: number) => (n === 1 ? '1 item' : `${n} itens`)

export const reuniao = () => ({
  titulo: 'Reunião',
  introducao:
    'Escolha o que levar para a conversa com a escola. A prévia mostra o que ela vai ler.',
  naoLeu: 'Não foi possível montar o resumo agora. Nada foi apagado.',
  tentarDeNovo: 'Tentar de novo',
  periodo: {
    rotulo: 'Período',
    prontos: {
      four_weeks: 'Últimas 4 semanas',
      twelve_weeks: 'Últimas 12 semanas',
      this_year: 'Este ano, desde janeiro',
    } satisfies Record<PeriodPreset, string>,
    datas: 'Escolher as datas',
    de: (data: string) => `De ${data}`,
    ate: (data: string) => `Até ${data}`,
    primeiroDia: 'Primeiro dia',
    ultimoDia: 'Último dia',
    dicaDoPrimeiro: 'Abre o calendário',
    dicaDoUltimo: 'Abre o calendário',
  },
  secoes: {
    rotulo: 'O que incluir',
    escolhidas: (n: number, total: number) =>
      n === total ? 'Todas as seções' : `${n} de ${total} seções`,
    sempre: '“O que funcionou” abre sempre o resumo e não pode ser desligado.',
    nomes: {
      days: 'Dias na escola',
      incidents: 'Incidentes',
      chats: 'Conversas com a escola',
      supports: 'Apoios',
      goals: 'Metas e perguntas',
    } satisfies Record<OptionalSection, string>,
  },
  previa: {
    titulo: 'Prévia · 1 página',
    ampliar: 'Ampliar a folha',
    reduzir: 'Ver a folha inteira',
    dicaDaFolha: 'Deslize para os lados para ler a folha ampliada.',
    cabeTudo: 'Tudo coube em uma página.',
    escondidos: (n: number) =>
      n === 1
        ? '1 item que você escondeu não entra na folha nem no texto.'
        : `${n} itens que você escondeu não entram na folha nem no texto.`,
    antigas: (n: number) =>
      `Em ${itens(n)}, a sua mudança saiu porque os fatos ou o período mudaram. Confira antes de levar.`,
    verTexto: 'Ver o texto completo',
    textoCompleto: 'Texto completo',
  },
  pdf: {
    antes:
      'O PDF é esta folha, em A4 e preto e branco. Ele não tem senha: quem receber consegue ler e repassar. Antes de mandar, releia o texto e confira se não ficou o nome de alguém.',
    compartilhar: 'Compartilhar em PDF',
    gerando: 'Preparando o PDF…',
    falhou:
      'Não foi possível preparar ou compartilhar o PDF agora. O diário continua igual. Tente de novo.',
  },
  copiar: {
    antes:
      'Copie para colar em uma mensagem ou em um e-mail. O teclado e o app onde você colar podem ler o texto.',
    copiar: 'Copiar o texto',
    copiado: 'Texto copiado',
    falhou: 'Não foi possível copiar agora. Tente de novo.',
  },
  itens: {
    titulo: 'Itens do resumo',
    ajuda:
      'Mude ou esconda um item só neste resumo. O diário continua como está. Se o app fechar, o resumo volta ao original.',
    quantos: itens,
    ver: 'Ver os itens',
    nomeDeVer: (secao: string) => `Ver os itens: ${secao}`,
    recolher: 'Recolher os itens',
    nomeDeRecolher: (secao: string) => `Recolher os itens: ${secao}`,
    verMais: 'Ver mais itens',
    nomeDeVerMais: (secao: string) => `Ver mais itens: ${secao}`,
    editar: 'Editar',
    nomeDeEditar: (item: string) => `Editar: ${item}`,
    esconder: 'Esconder',
    nomeDeEsconder: (item: string) => `Esconder: ${item}`,
    mostrar: 'Mostrar de novo',
    nomeDeMostrar: (item: string) => `Mostrar de novo: ${item}`,
    voltarAoOriginal: 'Voltar ao original',
    nomeDeVoltarAoOriginal: (item: string) => `Voltar ao original: ${item}`,
    conferido: 'Já conferi',
    nomeDeConferido: (item: string) => `Já conferi: ${item}`,
    escondido: 'Escondido',
    editado: 'Editado só aqui',
    antiga: 'Confira: voltou ao original',
    foraDaPagina: 'Só no texto completo',
    emParte: 'Em parte na folha',
  },
  edicao: {
    titulo: 'Editar no resumo',
    texto: 'Como este item aparece no resumo',
    ajuda: 'Muda só este resumo. O registro no diário continua como está.',
    falta: 'Escreva uma frase. Para tirar o item, feche e toque em Esconder.',
    usar: 'Usar no resumo',
  },
})
