// Cada frase conta o que o código faz. Mudou o código, mude aqui, em docs/privacidade/ e na política.
export const sobre = () => ({
  titulo: 'Sobre o Pitoku',
  resumo: 'Onde o diário fica, o que o app não faz, a versão e o contato.',
  abrir: 'Ver sobre o Pitoku',
  onde: {
    titulo: 'Onde o diário fica',
    texto:
      'Só neste aparelho, cifrado. Não há conta, anúncio nem medição de uso, e nós não recebemos o diário. Ele só sai daqui se você guardar uma cópia ou levar o resumo da reunião.',
  },
  aoApagar: {
    titulo: 'Se você apagar o app',
    texto:
      'O diário vai junto. Ele fica fora do backup do iCloud e do Google, e nós não temos como recuperar. Só volta com uma cópia guardada fora do aparelho e a senha dela.',
    chaveNoIPhone:
      'A chave do diário pode continuar no iPhone, sem mostrar nada dele. Para tirar também a chave, use antes Apagar tudo.',
  },
  naoFaz: {
    titulo: 'O que o Pitoku não faz',
    texto:
      'Não faz diagnóstico, não dá parecer e não dá nota à escola. Ajuda a família a se organizar e não substitui a escola, a equipe clínica nem orientação jurídica.',
  },
  politica: {
    titulo: 'Política de privacidade',
    texto: 'Conta tudo isso com mais detalhe. Abre no navegador e precisa de internet.',
    abrir: 'Ler a política',
  },
  contato: {
    titulo: 'Fale com a gente',
    texto: (email: string) =>
      `Escreva para ${email}. Não mande nome, foto nem documento da criança.`,
    abrir: 'Escrever um e-mail',
    /** Para o leitor de tela. */
    dica: 'Abre o seu app de e-mail.',
    naoAbriu: (email: string) => ({
      titulo: 'Não deu para abrir o e-mail',
      mensagem: `Se quiser, escreva para ${email} de outro lugar.`,
    }),
  },
  app: {
    titulo: 'O app',
    versao: (versao: string) => `Versão ${versao}`,
    licencas: 'Ver as licenças',
  },
  licencas: {
    titulo: 'Licenças',
    descricao:
      'O Pitoku usa código e letras feitos por outras pessoas. Toque em um nome para ler a licença, no texto original, quase sempre em inglês.',
    /** Para o leitor de tela. */
    dica: 'Mostra o texto da licença.',
  },
})
