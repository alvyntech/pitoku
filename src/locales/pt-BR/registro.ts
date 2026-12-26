import type { TipoDeRegistro } from '@/domain/registro'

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

export const registro = () => ({
  titulo: 'Novo registro',
  descricao:
    'Por enquanto, só dá para guardar Dia completo, na tela Hoje. Se quiser experimentar o campo, use um exemplo inventado.',
  oQueAconteceu: 'O que aconteceu?',
  exemplo: 'Uma frase já basta.',
  lembreteDeNomes: 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.',
  aguardando: 'Aguardando resposta',
  tipos,
})
