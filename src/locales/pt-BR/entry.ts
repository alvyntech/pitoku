import type { Terms } from '@/domain/region'
import type { Channel, Role, EntryType } from '@/domain/entry'

/** `name` cabe no botão, `title` abre o registro e `quando` explica o tipo. */
const tipos: Record<EntryType, { nome: string; title: string; quando: string }> = {
  full_day: {
    nome: 'Dia completo',
    title: 'Dia completo',
    quando: 'Ficou na escola durante todo o período.',
  },
  short_day: {
    nome: 'Dia encurtado',
    title: 'Dia encurtado',
    quando: 'Entrou mais tarde ou saiu antes do horário.',
  },
  stay_home: {
    nome: 'Ficar em casa',
    title: 'Pedido para ficar em casa',
    quando: 'A escola pediu que ficasse em casa.',
  },
  incident: {
    nome: 'Incidente',
    title: 'Incidente',
    quando: 'Um fato que você quer lembrar.',
  },
  chat: {
    nome: 'Conversa',
    title: 'Conversa com a escola',
    quando: 'Uma troca com a equipe escolar.',
  },
  worked: {
    nome: 'Funcionou',
    title: 'Algo que funcionou',
    quando: 'Um apoio ou uma situação que ajudou.',
  },
}

/** A pergunta do texto livre. Descreve um fato, sem pedir conclusão. */
const perguntas: Record<EntryType, string> = {
  full_day: 'Observação',
  short_day: 'Observação',
  stay_home: 'Motivo informado pela escola',
  incident: 'O que aconteceu?',
  chat: 'O que vocês conversaram?',
  worked: 'O que ajudou?',
}

const meios: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  phone_call: 'Ligação',
  written_note: 'Bilhete',
  meeting: 'Reunião',
  in_person: 'Pessoalmente',
}

const papeis = (termos: Terms): Record<Role, string> => ({
  teacher: 'Professor(a)',
  specialist_teacher: termos.specialistTeacher,
  support_staff: termos.supportStaff,
  principal: 'Direção',
  coordinator: 'Coordenação',
  front_office: 'Secretaria',
  classmate_a: 'Colega A',
  other: 'Outro',
})

export const registro = (termos: Terms) => ({
  titulo: 'Novo registro',
  escolhaUmaOpcao: 'Escolha uma opção',
  escolhaOTipo: 'O que você quer guardar?',
  trocarTipo: 'Trocar o tipo',
  data: 'Data',
  soAData: 'Só a data é obrigatória.',
  horasFora: 'Horas fora da escola',
  exemploDeHoras: 'Ex.: 1,5',
  horasInvalidas: 'Escreva um número de 0 a 24, como 1,5.',
  quemParticipou: 'Quem participou?',
  quemPediu: 'Quem fez o pedido?',
  meio: 'Meio da conversa',
  apoio: 'Qual apoio ajudou?',
  naoInformado: 'Não informado',
  resposta: 'Resposta da escola',
  perguntas,
  roles: papeis(termos),
  channels: meios,
  exemplo: 'Uma frase já basta.',
  lembreteDeNomes: 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.',
  waiting: 'Aguardando resposta',
  guardar: 'Guardar no diário',
  guardando: 'Guardando…',
  naoGuardou: 'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
  confiraAsHoras: 'Confira as horas fora da escola para guardar.',
  naoLeu: 'Não foi possível abrir o novo registro agora. Nada foi apagado.',
  tentarDeNovo: 'Tentar de novo',
  recuperado: 'Você já tinha começado este registro. Pode continuar de onde parou.',
  comecarOutro: 'Começar outro',
  editar: {
    titulo: 'Editar registro',
    guardar: 'Guardar alterações',
    tipo: 'Qual tipo combina melhor?',
    semResposta: 'Não informado',
    respondida: 'Respondida',
    respostaAntes: 'O dia da resposta ficou antes da conversa. Confira as duas datas.',
    naoLeu: 'Não foi possível abrir o registro para editar. Nada foi apagado.',
  },
  descartar: {
    titulo: 'Começar outro registro?',
    mensagem: 'O que está neste ainda não foi guardado e vai se perder.',
    ficar: 'Continuar este',
    sair: 'Começar outro',
  },
  types: tipos,
})
