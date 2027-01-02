// Each sentence tells what the code does. If the code changes, change it here, in docs/privacidade/ and in
// the privacy policy.
export const about = () => ({
  title: 'Sobre o Pitoku',
  summary: 'Onde o diário fica, o que o app não faz, a versão e o contato.',
  open: 'Ver sobre o Pitoku',
  where: {
    title: 'Onde o diário fica',
    text: 'Só neste aparelho, cifrado. Não há conta, anúncio nem medição de uso, e nós não recebemos o diário. Ele só sai daqui se você guardar uma cópia ou levar o resumo da reunião.',
  },
  onUninstall: {
    title: 'Se você apagar o app',
    text: 'O diário vai junto. Ele fica fora do backup do iCloud e do Google, e nós não temos como recuperar. Só volta com uma cópia guardada fora do aparelho e a senha dela.',
    iphoneKey:
      'A chave do diário pode continuar no iPhone, sem mostrar nada dele. Para tirar também a chave, use antes Apagar tudo.',
  },
  doesNot: {
    title: 'O que o Pitoku não faz',
    text: 'Não faz diagnóstico, não dá parecer e não dá nota à escola. Ajuda a família a se organizar e não substitui a escola, a equipe clínica nem orientação jurídica.',
  },
  policy: {
    title: 'Política de privacidade',
    text: 'Conta tudo isso com mais detalhe. Abre no navegador e precisa de internet.',
    open: 'Ler a política',
  },
  contact: {
    title: 'Fale com a gente',
    text: (email: string) =>
      `Escreva para ${email}. Não mande nome, foto nem documento da criança.`,
    open: 'Escrever um e-mail',
    /** For the screen reader. */
    hint: 'Abre o seu app de e-mail.',
    openFailed: (email: string) => ({
      title: 'Não deu para abrir o e-mail',
      message: `Se quiser, escreva para ${email} de outro lugar.`,
    }),
  },
  app: {
    title: 'O app',
    version: (version: string) => `Versão ${version}`,
    licenses: 'Ver as licenças',
  },
  licenses: {
    title: 'Licenças',
    description:
      'O Pitoku usa código e letras feitos por outras pessoas. Toque em um nome para ler a licença, no texto original, quase sempre em inglês.',
    /** For the screen reader. */
    hint: 'Mostra o texto da licença.',
  },
})
