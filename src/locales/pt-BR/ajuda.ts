import type { Terms } from '@/domain/region'

export const ajuda = ({ plan: plano }: Terms) => ({
  titulo: 'Ajuda',
  aviso: {
    titulo: 'Não é orientação jurídica',
    texto:
      'Estes textos só explicam as palavras. Eles não avaliam a escola nem dizem o que fazer no seu caso. Para isso, converse com um profissional do direito.',
  },
  termos: {
    titulo: 'O que cada nome quer dizer',
    descricao: `As palavras que aparecem no ${plano.acronym} e nas reuniões.`,
  },
  canais: {
    titulo: 'Canais oficiais',
    descricao: 'Você pode começar pela equipe da escola. Estes são canais públicos, se precisar.',
    abrir: 'Abrir o site',
  },
  fontes: {
    titulo: 'Fontes',
    descricao: 'Esta tela funciona sem internet. Só os links precisam de conexão.',
    abrir: 'Abrir a página',
    /** Para o leitor de tela. */
    dica: 'Abre no navegador e precisa de internet.',
  },
  fonte: (nome: string, trecho?: string) => `Fonte: ${trecho ? `${nome}, ${trecho}` : nome}.`,
  conferidaEm: (data: string) => `Conferida em ${data.split('-').reverse().join('/')}.`,
  linkNaoAbriu: {
    titulo: 'Não deu para abrir o link',
    mensagem: (url: string) => `Se quiser, digite o endereço no navegador: ${url}`,
  },
})
