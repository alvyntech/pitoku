const comMaiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

export const diario = () => ({
  titulo: 'Diário',
  dia: comMaiuscula,
  filtrar: 'Filtrar',
  todosOsTipos: 'Todos os tipos',
  tipo: 'Tipo de registro',
  limpar: 'Limpar filtros',
  encontrados: (quantos: number) =>
    quantos === 1 ? '1 registro com este filtro' : `${quantos} registros com este filtro`,
  abrir: 'Abre o registro',
  naoLeu: 'Não foi possível abrir o diário agora. Nada foi apagado.',
  tentarDeNovo: 'Tentar de novo',
  vazio: {
    diario: {
      titulo: 'Nenhum registro ainda',
      descricao: 'Que tal começar com algo que ajudou? Uma frase já basta.',
    },
    tipo: {
      titulo: 'Nenhum registro deste tipo',
      descricao: 'Escolha outro tipo ou limpe os filtros para ver o diário todo.',
    },
    aguardando: {
      titulo: 'Nenhuma conversa aguardando resposta',
      descricao: 'As conversas respondidas continuam no diário. Limpe os filtros para ver todas.',
    },
    juntos: {
      titulo: 'Nenhum registro com estes filtros',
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
  },
})
