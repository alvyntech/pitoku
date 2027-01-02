import type { Terms } from '@/domain/region'
import type { Channel, Role, EntryType } from '@/domain/entry'

/** `name` fits on the button, `title` opens the entry and `when` explains the type. */
const types: Record<EntryType, { name: string; title: string; when: string }> = {
  full_day: {
    name: 'Dia completo',
    title: 'Dia completo',
    when: 'Ficou na escola durante todo o período.',
  },
  short_day: {
    name: 'Dia encurtado',
    title: 'Dia encurtado',
    when: 'Entrou mais tarde ou saiu antes do horário.',
  },
  stay_home: {
    name: 'Ficar em casa',
    title: 'Pedido para ficar em casa',
    when: 'A escola pediu que ficasse em casa.',
  },
  incident: {
    name: 'Incidente',
    title: 'Incidente',
    when: 'Um fato que você quer lembrar.',
  },
  chat: {
    name: 'Conversa',
    title: 'Conversa com a escola',
    when: 'Uma troca com a equipe escolar.',
  },
  worked: {
    name: 'Funcionou',
    title: 'Algo que funcionou',
    when: 'Um apoio ou uma situação que ajudou.',
  },
}

/** The question for the free text. It describes a fact, without asking for a conclusion. */
const questions: Record<EntryType, string> = {
  full_day: 'Observação',
  short_day: 'Observação',
  stay_home: 'Motivo informado pela escola',
  incident: 'O que aconteceu?',
  chat: 'O que vocês conversaram?',
  worked: 'O que ajudou?',
}

const channels: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  phone_call: 'Ligação',
  written_note: 'Bilhete',
  meeting: 'Reunião',
  in_person: 'Pessoalmente',
}

const roles = (terms: Terms): Record<Role, string> => ({
  teacher: 'Professor(a)',
  specialist_teacher: terms.specialistTeacher,
  support_staff: terms.supportStaff,
  principal: 'Direção',
  coordinator: 'Coordenação',
  front_office: 'Secretaria',
  classmate_a: 'Colega A',
  other: 'Outro',
})

export const entry = (terms: Terms) => ({
  title: 'Novo registro',
  selectOption: 'Escolha uma opção',
  selectType: 'O que você quer guardar?',
  changeType: 'Trocar o tipo',
  date: 'Data',
  onlyDateRequired: 'Só a data é obrigatória.',
  hoursOut: 'Horas fora da escola',
  hoursExample: 'Ex.: 1,5',
  invalidHours: 'Escreva um número de 0 a 24, como 1,5.',
  whoTookPart: 'Quem participou?',
  whoAsked: 'Quem fez o pedido?',
  channel: 'Meio da conversa',
  support: 'Qual apoio ajudou?',
  notGiven: 'Não informado',
  reply: 'Resposta da escola',
  questions,
  roles: roles(terms),
  channels,
  example: 'Uma frase já basta.',
  namesReminder: 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.',
  waiting: 'Aguardando resposta',
  save: 'Guardar no diário',
  saving: 'Guardando…',
  saveFailed: 'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
  checkHours: 'Confira as horas fora da escola para guardar.',
  loadFailed: 'Não foi possível abrir o novo registro agora. Nada foi apagado.',
  retry: 'Tentar de novo',
  recovered: 'Você já tinha começado este registro. Pode continuar de onde parou.',
  startAnother: 'Começar outro',
  edit: {
    title: 'Editar registro',
    save: 'Guardar alterações',
    type: 'Qual tipo combina melhor?',
    noReply: 'Não informado',
    replied: 'Respondida',
    replyBeforeChat: 'O dia da resposta ficou antes da conversa. Confira as duas datas.',
    loadFailed: 'Não foi possível abrir o registro para editar. Nada foi apagado.',
  },
  discard: {
    title: 'Começar outro registro?',
    message: 'O que está neste ainda não foi guardado e vai se perder.',
    stay: 'Continuar este',
    leave: 'Começar outro',
  },
  types,
})
