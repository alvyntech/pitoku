import type { Termos } from '@/domain/localidade'
import type { Meio, Papel, TipoDeRegistro } from '@/domain/registro'

/** `nome` cabe no botão, `titulo` abre o registro e `quando` explica o tipo. */
const tipos: Record<TipoDeRegistro, { nome: string; titulo: string; quando: string }> = {
  dia_completo: {
    nome: 'Dia completo',
    titulo: 'Dia completo',
    quando: 'Ficou na escola durante todo o período.',
  },
  dia_encurtado: {
    nome: 'Dia encurtado',
    titulo: 'Dia encurtado',
    quando: 'Entrou mais tarde ou saiu antes do horário.',
  },
  ficar_em_casa: {
    nome: 'Ficar em casa',
    titulo: 'Pedido para ficar em casa',
    quando: 'A escola pediu que ficasse em casa.',
  },
  incidente: {
    nome: 'Incidente',
    titulo: 'Incidente',
    quando: 'Um fato que você quer lembrar.',
  },
  conversa: {
    nome: 'Conversa',
    titulo: 'Conversa com a escola',
    quando: 'Uma troca com a equipe escolar.',
  },
  funcionou: {
    nome: 'Funcionou',
    titulo: 'Algo que funcionou',
    quando: 'Um apoio ou uma situação que ajudou.',
  },
}

/** A pergunta do texto livre. Descreve um fato, sem pedir conclusão. */
const perguntas: Record<TipoDeRegistro, string> = {
  dia_completo: 'Observação',
  dia_encurtado: 'Observação',
  ficar_em_casa: 'Motivo informado pela escola',
  incidente: 'O que aconteceu?',
  conversa: 'O que vocês conversaram?',
  funcionou: 'O que ajudou?',
}

const meios: Record<Meio, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  ligacao: 'Ligação',
  bilhete: 'Bilhete',
  reuniao: 'Reunião',
  pessoalmente: 'Pessoalmente',
}

const papeis = (termos: Termos): Record<Papel, string> => ({
  professor: 'Professor(a)',
  professor_especializado: termos.professorEspecializado,
  profissional_de_apoio: termos.profissionalDeApoio,
  direcao: 'Direção',
  coordenacao: 'Coordenação',
  secretaria: 'Secretaria',
  colega_a: 'Colega A',
  outro: 'Outro',
})

export const registro = (termos: Termos) => ({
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
  papeis: papeis(termos),
  meios,
  exemplo: 'Uma frase já basta.',
  lembreteDeNomes: 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.',
  aguardando: 'Aguardando resposta',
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
  tipos,
})
