const comMaiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** O nome do que foi filtrado muda o texto a cada filtro, e o leitor de tela só anuncia o que mudou. */
const comFiltros = (tipo: string | null, aguardando: boolean, resultado: string) => {
  const filtros =
    tipo && aguardando ? `${tipo}, aguardando resposta` : (tipo ?? 'Aguardando resposta')
  return `${filtros}: ${resultado}`
}

export const diario = () => ({
  titulo: 'Diário',
  dia: comMaiuscula,
  filtrar: 'Filtrar',
  todosOsTipos: 'Todos os tipos',
  tipo: 'Tipo de registro',
  limpar: 'Limpar filtros',
  encontrados: (quantos: number, tipo: string | null, aguardando: boolean) =>
    comFiltros(tipo, aguardando, quantos === 1 ? '1 registro' : `${quantos} registros`),
  abrir: 'Abre o registro',
  naoLeu: 'Não foi possível abrir o diário agora. Nada foi apagado.',
  tentarDeNovo: 'Tentar de novo',
  vazio: {
    diario: {
      titulo: () => 'Nenhum registro ainda',
      descricao: 'Que tal começar com algo que ajudou? Uma frase já basta.',
    },
    tipo: {
      titulo: (tipo: string | null) => comFiltros(tipo, false, 'nenhum registro'),
      descricao: 'Escolha outro tipo ou limpe os filtros para ver o diário todo.',
    },
    aguardando: {
      titulo: () => 'Nenhuma conversa aguardando resposta',
      descricao: 'As conversas respondidas continuam no diário. Limpe os filtros para ver todas.',
    },
    juntos: {
      titulo: (tipo: string | null) => comFiltros(tipo, true, 'nenhum registro'),
      descricao: 'Só conversas podem aguardar resposta. Escolha outro tipo ou limpe os filtros.',
    },
  },
  comecar: 'Novo registro',
  registro: {
    titulo: 'Registro',
    data: 'Data',
    respondidaEm: 'Respondida em',
    pergunta: 'A escola já respondeu?',
    dataDaResposta: 'Dia da resposta',
    dicaDaData: 'Escolhe o dia da resposta',
    marcar: 'Marcar como respondida',
    marcada: 'Conversa respondida. Ela continua no diário.',
    desfeito: 'A conversa voltou a aguardar resposta.',
    naoMarcou: 'Não foi possível marcar agora. A conversa continua aguardando. Tente de novo.',
    naoDesfez: 'Não foi possível desfazer. A conversa continua respondida. Tente de novo.',
    naoLeu: 'Não foi possível abrir o registro agora. Nada foi apagado.',
    ausente: 'Este registro não está no diário.',
    editar: 'Editar',
    editado: 'Registro atualizado. Como estava antes continua em versões anteriores.',
    apagar: 'Apagar registro',
    dicaDeApagar: 'Apaga na hora. Dá para desfazer antes de sair desta tela.',
    apagado: 'Registro apagado.',
    prazo:
      'Dá para desfazer até você sair desta tela ou fechar o aviso. Depois, o registro e as versões anteriores não voltam.',
    devolvido: 'O registro voltou ao diário, com as versões anteriores.',
    naoApagou: 'Não foi possível apagar agora. O registro continua no diário. Tente de novo.',
    naoDevolveu: 'Não foi possível trazer o registro de volta. Tente de novo antes de sair daqui.',
    versoes: 'Versões anteriores',
    verVersoes: (n: number) =>
      n === 1 ? 'Ver a versão anterior' : `Ver as ${n} versões anteriores`,
    esconderVersoes: 'Esconder versões anteriores',
    /** O dia e a hora da edição que mudou esta versão. */
    ate: (quando: string) => `Como estava até ${quando}`,
  },
})
