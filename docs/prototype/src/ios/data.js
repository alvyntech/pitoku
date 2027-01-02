// Dados fictícios. O dia de hoje é fixo, para as telas serem sempre as mesmas.
const TODAY = '2027-03-18'

const TYPES = {
  full_day: { name: 'Dia completo', title: 'Dia completo', when: 'Ficou na escola durante todo o período.', ask: 'Observação', fields: [] },
  short_day: { name: 'Dia encurtado', title: 'Dia encurtado', when: 'Entrou mais tarde ou saiu antes do horário.', ask: 'Observação', fields: ['hours'] },
  stay_home: { name: 'Ficar em casa', title: 'Pedido para ficar em casa', when: 'A escola pediu que ficasse em casa.', ask: 'Motivo informado pela escola', fields: ['role'] },
  incident: { name: 'Incidente', title: 'Incidente', when: 'Um fato que você quer lembrar.', ask: 'O que aconteceu?', fields: ['role'] },
  chat: { name: 'Conversa', title: 'Conversa com a escola', when: 'Uma troca com a equipe escolar.', ask: 'O que vocês conversaram?', fields: ['channel', 'role', 'waiting'] },
  worked: { name: 'Funcionou', title: 'Algo que funcionou', when: 'Um apoio ou uma situação que ajudou.', ask: 'O que ajudou?', fields: ['support'] },
}

const ROLES = ['Professor(a)', 'Profissional de apoio', 'Direção', 'Coordenação', 'Secretaria', 'Colega A', 'Outro']
const CHANNELS = ['WhatsApp', 'E-mail', 'Ligação', 'Bilhete', 'Reunião', 'Pessoalmente']
const ANSWERS = ['Sim', 'Em parte', 'Não', 'Não sei']
const PERIODS = { 27: 'Últimas 4 semanas', 83: 'Últimas 12 semanas', 76: 'Este ano, desde janeiro' }
const SECTIONS = { days: 'Dias na escola', incidents: 'Incidentes', chats: 'Conversas com a escola', supports: 'Apoios', goals: 'Metas e perguntas' }

const seed = () => ({
  profile: { nick: 'Léo', grade: '8º ano' },
  entries: [
    ['chat', '2027-03-17', 'Perguntei sobre o tempo extra na próxima prova.', { channel: 'WhatsApp', role: 'Professor(a)', waiting: true }],
    ['worked', '2027-03-17', 'Com o roteiro visual, começou a atividade por conta própria.', { support: 'Roteiro visual das atividades' }],
    ['full_day', '2027-03-16', ''],
    ['full_day', '2027-03-15', ''],
    ['worked', '2027-03-10', 'A pausa na biblioteca ajudou na volta para a sala.', {}],
    ['chat', '2027-03-09', 'Pedi a data da próxima reunião.', { channel: 'Bilhete', role: 'Coordenação', waiting: true }],
    ['short_day', '2027-03-08', 'Saiu após o almoço, a pedido da escola.', { hours: '2' }],
    ['full_day', '2027-03-05', ''],
    ['incident', '2027-03-04', 'O sinal tocou durante a leitura. A turma fez uma pausa.', { role: 'Professor(a)' }],
    ['full_day', '2027-03-02', ''],
    ['chat', '2027-03-01', 'Combinamos um aviso antes das trocas de sala.', { channel: 'Reunião', role: 'Coordenação' }],
    ['stay_home', '2027-02-24', 'A escola avisou que a sala estava em manutenção.', { role: 'Direção' }],
    ['worked', '2027-02-11', 'Saber a ordem das aulas ajudou na chegada.', {}],
  ].map(([type, date, note, more], i) => ({ id: 'e' + i, type, date, note, ...more })),
  goals: [
    { id: 'g0', text: 'Começar as atividades com mais autonomia', criterion: 'Iniciar a tarefa após consultar o roteiro, em 3 de 5 oportunidades.' },
    { id: 'g1', text: 'Participar das conversas em grupo', criterion: '' },
  ],
  supports: [
    { id: 's0', text: 'Roteiro visual das atividades', answer: 'Sim' },
    { id: 's1', text: 'Tempo extra para as tarefas', answer: 'Em parte' },
    { id: 's2', text: 'Pausa em local tranquilo', answer: '' },
  ],
})
