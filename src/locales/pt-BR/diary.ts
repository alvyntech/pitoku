const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * The name of what was filtered changes the text on each filter, and the screen reader announces only what
 * changed.
 */
const withFilters = (type: string | null, waiting: boolean, result: string) => {
  const filters = type && waiting ? `${type}, aguardando resposta` : (type ?? 'Aguardando resposta')
  return `${filters}: ${result}`
}

export const diary = () => ({
  title: 'Diário',
  day: capitalize,
  filter: 'Filtrar',
  filterEntries: 'Filtrar registros',
  filterOn: 'Filtrar registros, filtro ligado',
  allTypes: 'Todos os tipos',
  type: 'Tipo de registro',
  clear: 'Limpar filtros',
  found: (count: number, type: string | null, waiting: boolean) =>
    withFilters(type, waiting, count === 1 ? '1 registro' : `${count} registros`),
  open: 'Abre o registro',
  loadFailed: 'Não foi possível abrir o diário agora. Nada foi apagado.',
  retry: 'Tentar de novo',
  empty: {
    diary: {
      title: () => 'Nenhum registro ainda',
      description: 'Que tal começar com algo que ajudou? Uma frase já basta.',
    },
    type: {
      title: (type: string | null) => withFilters(type, false, 'nenhum registro'),
      description: 'Escolha outro tipo ou limpe os filtros para ver o diário todo.',
    },
    waiting: {
      title: () => 'Nenhuma conversa aguardando resposta',
      description: 'As conversas respondidas continuam no diário. Limpe os filtros para ver todas.',
    },
    together: {
      title: (type: string | null) => withFilters(type, true, 'nenhum registro'),
      description: 'Só conversas podem aguardar resposta. Escolha outro tipo ou limpe os filtros.',
    },
  },
  start: 'Novo registro',
  entry: {
    title: 'Registro',
    date: 'Data',
    repliedOn: 'Respondida em',
    question: 'A escola já respondeu?',
    replyDate: 'Dia da resposta',
    dateHint: 'Abre o calendário',
    mark: 'Marcar como respondida',
    checked: 'Conversa respondida. Ela continua no diário.',
    undone: 'A conversa voltou a aguardar resposta.',
    markFailed: 'Não foi possível marcar agora. A conversa continua aguardando. Tente de novo.',
    undoFailed: 'Não foi possível desfazer. A conversa continua respondida. Tente de novo.',
    loadFailed: 'Não foi possível abrir o registro agora. Nada foi apagado.',
    missing: 'Este registro não está no diário.',
    edit: 'Editar',
    edited: 'Registro atualizado. Como estava antes continua em versões anteriores.',
    remove: 'Apagar registro',
    removeHint: 'Apaga na hora. Dá para desfazer antes de sair desta tela.',
    removed: 'Registro apagado.',
    deadline:
      'Dá para desfazer até você sair desta tela ou fechar o aviso. Depois, o registro e as versões anteriores não voltam.',
    restored: 'O registro voltou ao diário, com as versões anteriores.',
    removeFailed: 'Não foi possível apagar agora. O registro continua no diário. Tente de novo.',
    restoreFailed:
      'Não foi possível trazer o registro de volta. Tente de novo antes de sair daqui.',
    versions: 'Versões anteriores',
    showVersions: (n: number) =>
      n === 1 ? 'Ver a versão anterior' : `Ver as ${n} versões anteriores`,
    hideVersions: 'Esconder versões anteriores',
    /** The day and time of the edit that changed this version. */
    until: (when: string) => `Como estava até ${when}`,
  },
})
