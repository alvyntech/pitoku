import type { Terms } from '@/domain/region'

export const help = ({ plan }: Terms) => ({
  title: 'Ajuda',
  notice: {
    title: 'Não é orientação jurídica',
    text: 'Estes textos só explicam as palavras. Eles não avaliam a escola nem dizem o que fazer no seu caso. Para isso, converse com um profissional do direito.',
  },
  terms: {
    title: 'O que cada nome quer dizer',
    description: `As palavras que aparecem no ${plan.acronym} e nas reuniões.`,
  },
  services: {
    title: 'Canais oficiais',
    description: 'Você pode começar pela equipe da escola. Estes são canais públicos, se precisar.',
    open: 'Abrir o site',
  },
  sources: {
    title: 'Fontes',
    description: 'Esta tela funciona sem internet. Só os links precisam de conexão.',
    open: 'Abrir a página',
    /** Para o leitor de tela. */
    hint: 'Abre no navegador e precisa de internet.',
  },
  source: (name: string, passage?: string) => `Fonte: ${passage ? `${name}, ${passage}` : name}.`,
  checkedOn: (date: string) => `Conferida em ${date.split('-').reverse().join('/')}.`,
  linkFailed: {
    title: 'Não deu para abrir o link',
    message: (url: string) => `Se quiser, digite o endereço no navegador: ${url}`,
  },
})
