export const navigation = () => ({
  brand: 'Pitoku',
  tabs: { today: 'Hoje', diary: 'Diário', plan: 'Plano escolar', meeting: 'Reunião' },
  iosTabLabel: (name: string, position: number, total: number) =>
    `${name}, aba ${position} de ${total}`,
  addEntry: 'Registrar',
  addEntryHint: 'Abre um novo registro',
  menu: 'Menu',
  openMenu: 'Abrir menu',
  closeMenu: 'Fechar menu',
  help: 'Ajuda',
  settings: 'Ajustes',
  back: 'Voltar',
  close: 'Fechar',
  leaveWithoutSaving: {
    title: 'Sair sem guardar?',
    message: 'O que você escreveu ainda não foi guardado e vai se perder.',
    stay: 'Continuar escrevendo',
    leave: 'Sair sem guardar',
  },
})
