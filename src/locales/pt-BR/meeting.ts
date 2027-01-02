import type { PeriodPreset } from '@/domain/period'
import type { OptionalSection } from '@/domain/summary'

const items = (n: number) => (n === 1 ? '1 item' : `${n} itens`)

export const meeting = () => ({
  title: 'Reunião',
  introduction:
    'Escolha o que levar para a conversa com a escola. A prévia mostra o que ela vai ler.',
  loadFailed: 'Não foi possível montar o resumo agora. Nada foi apagado.',
  retry: 'Tentar de novo',
  period: {
    label: 'Período',
    presets: {
      four_weeks: 'Últimas 4 semanas',
      twelve_weeks: 'Últimas 12 semanas',
      this_year: 'Este ano, desde janeiro',
    } satisfies Record<PeriodPreset, string>,
    dates: 'Escolher as datas',
    from: (date: string) => `De ${date}`,
    to: (date: string) => `Até ${date}`,
    firstDay: 'Primeiro dia',
    lastDay: 'Último dia',
    firstHint: 'Abre o calendário',
    lastHint: 'Abre o calendário',
  },
  sections: {
    label: 'O que incluir',
    selectedCount: (n: number, total: number) =>
      n === total ? 'Todas as seções' : `${n} de ${total} seções`,
    always: '“O que funcionou” abre sempre o resumo e não pode ser desligado.',
    names: {
      days: 'Dias na escola',
      incidents: 'Incidentes',
      chats: 'Conversas com a escola',
      supports: 'Apoios',
      goals: 'Metas e perguntas',
    } satisfies Record<OptionalSection, string>,
  },
  preview: {
    title: 'Prévia · 1 página',
    enlarge: 'Ampliar a folha',
    reduce: 'Ver a folha inteira',
    pageHint: 'Deslize para os lados para ler a folha ampliada.',
    allFits: 'Tudo coube em uma página.',
    hiddenCount: (n: number) =>
      n === 1
        ? '1 item que você escondeu não entra na folha nem no texto.'
        : `${n} itens que você escondeu não entram na folha nem no texto.`,
    staleCount: (n: number) =>
      `Em ${items(n)}, a sua mudança saiu porque os fatos ou o período mudaram. Confira antes de levar.`,
    showText: 'Ver o texto completo',
    fullText: 'Texto completo',
  },
  pdf: {
    open: 'Compartilhar',
    before:
      'O PDF é esta folha, em A4 e preto e branco. Ele não tem senha: quem receber consegue ler e repassar. Antes de mandar, releia o texto e confira se não ficou o nome de alguém.',
    share: 'Compartilhar em PDF',
    generating: 'Preparando o PDF…',
    failed:
      'Não foi possível preparar ou compartilhar o PDF agora. O diário continua igual. Tente de novo.',
  },
  copy: {
    before:
      'Copie para colar em uma mensagem ou em um e-mail. O teclado e o app onde você colar podem ler o texto.',
    copy: 'Copiar o texto',
    copied: 'Texto copiado',
    failed: 'Não foi possível copiar agora. Tente de novo.',
  },
  items: {
    title: 'Itens do resumo',
    help: 'Mude ou esconda um item só neste resumo. O diário continua como está. Se o app fechar, o resumo volta ao original.',
    count: items,
    view: 'Ver os itens',
    viewA11yLabel: (section: string) => `Ver os itens: ${section}`,
    collapse: 'Recolher os itens',
    collapseA11yLabel: (section: string) => `Recolher os itens: ${section}`,
    showMore: 'Ver mais itens',
    showMoreA11yLabel: (section: string) => `Ver mais itens: ${section}`,
    edit: 'Editar',
    editA11yLabel: (item: string) => `Editar: ${item}`,
    hide: 'Esconder',
    hideA11yLabel: (item: string) => `Esconder: ${item}`,
    show: 'Mostrar de novo',
    showA11yLabel: (item: string) => `Mostrar de novo: ${item}`,
    revert: 'Voltar ao original',
    revertA11yLabel: (item: string) => `Voltar ao original: ${item}`,
    checked: 'Já conferi',
    checkedA11yLabel: (item: string) => `Já conferi: ${item}`,
    hidden: 'Escondido',
    edited: 'Editado só aqui',
    stale: 'Confira: voltou ao original',
    offPage: 'Só no texto completo',
    truncated: 'Em parte na folha',
  },
  edit: {
    title: 'Editar no resumo',
    text: 'Como este item aparece no resumo',
    help: 'Muda só este resumo. O registro no diário continua como está.',
    missing: 'Escreva uma frase. Para tirar o item, feche e toque em Esconder.',
    use: 'Usar no resumo',
  },
})
