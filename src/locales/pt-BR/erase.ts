export const erase = () => ({
  section: 'Apagar tudo',
  summary: 'Tira o diário deste aparelho e volta às boas-vindas. Antes, o app explica e pergunta.',
  open: 'Ver como apagar tudo',
  title: 'Apagar tudo',
  whatGoes: (nickname: string) =>
    `O diário de ${nickname} sai deste aparelho: perfil, metas, apoios, registros e revisões. Saem também a chave que protege o diário, os arquivos temporários do app e a aparência escolhida em Ajustes.`,
  noWayBack: 'Não dá para desfazer, e nós também não conseguimos recuperar.',
  whatStays:
    'O que você já salvou ou enviou para fora do app continua onde está, como uma cópia em uma pasta.',
  backupFirst: 'Quer guardar uma cópia antes?',
  backupExplanation: 'Com a cópia e a senha dela, você pode trazer o diário de volta depois.',
  saveBackup: 'Guardar uma cópia',
  erase: 'Apagar tudo',
  keep: 'Manter o diário',
  startFailed: 'Não foi possível apagar agora. Nada foi apagado. Tente de novo.',
  confirm: {
    title: 'Apagar tudo agora?',
    message: (nickname: string) =>
      `O diário de ${nickname} vai ser apagado deste aparelho, e não dá para desfazer.`,
  },
  erasing: 'Apagando…',
  erased: {
    title: 'Tudo foi apagado',
    message: 'O diário não está mais neste aparelho.',
  },
})
