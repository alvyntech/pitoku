import type { BackupFailure, DiarySummary } from '@/domain/backup'

const NOTHING_CHANGED = 'Nada mudou neste aparelho.'

const failures: Record<BackupFailure | 'load-failed' | 'replace-failed', string> = {
  'not-a-backup': `Este arquivo não é uma cópia do Pitoku. Procure um que termine em .pitoku. ${NOTHING_CHANGED}`,
  incomplete: `Falta uma parte deste arquivo. Se ele veio por mensagem ou por cabo, envie de novo e tente outra vez. ${NOTHING_CHANGED}`,
  newer: `Esta cópia foi feita por uma versão mais nova do Pitoku. Atualize o app e tente de novo. ${NOTHING_CHANGED}`,
  'wont-open': `A senha não abriu esta cópia. Confira maiúsculas, espaços e acentos. Se a senha for essa mesma, o arquivo pode ter sido alterado. ${NOTHING_CHANGED}`,
  damaged: `O conteúdo desta cópia está danificado, e ela não pode ser usada. Se você tiver outra, tente com ela. ${NOTHING_CHANGED}`,
  'load-failed': `Não foi possível ler a cópia agora. Tente de novo. ${NOTHING_CHANGED}`,
  'replace-failed': `Não foi possível trazer a cópia agora. Tente de novo. ${NOTHING_CHANGED}`,
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const backup = () => ({
  section: 'Cópia do diário',
  description:
    'O diário fica só neste aparelho. Uma cópia protegida por senha é o único jeito de levar o diário para outro celular ou de recuperar o que está nele.',
  openSave: 'Guardar uma cópia',
  openRestore: 'Trazer uma cópia',
  showPassword: 'Mostrar a senha',
  hidePassword: 'Esconder a senha',
  save: {
    title: 'Guardar uma cópia',
    description:
      'A cópia é um arquivo com o diário inteiro, como ele está hoje. Sem a senha, ninguém lê o que está nele.',
    noRecovery:
      'A senha não pode ser recuperada, nem por nós. Sem ela, a cópia não abre. Anote em um lugar seguro.',
    offDevice:
      'Guarde o arquivo fora deste aparelho. Se o celular se perder ou o app for apagado, só a cópia traz o diário de volta.',
    password: 'Crie uma senha para a cópia',
    passwordHelp:
      'Pelo menos 10 caracteres. Três ou quatro palavras que só você juntaria funcionam bem.',
    repeat: 'Escreva a senha de novo',
    passwordTooShort: 'Use pelo menos 10 caracteres.',
    passwordMismatch: 'As duas senhas estão diferentes.',
    create: 'Criar a cópia',
    creating: 'Protegendo a cópia…',
    createFailed: 'Não foi possível criar a cópia agora. O diário continua igual. Tente de novo.',
    ready: 'A cópia está pronta',
    saved: 'A cópia está na pasta escolhida',
    whereToSave:
      'Escolha onde guardar o arquivo. Sem isso, a cópia se perde quando você sair desta tela.',
    saveToFolder: 'Salvar em uma pasta',
    share: 'Compartilhar',
    shareOrSave: 'Compartilhar ou salvar',
    deliverFailed: 'Não foi possível guardar o arquivo aí. Tente de novo ou escolha outro lugar.',
  },
  restore: {
    title: 'Trazer uma cópia',
    description:
      'Escolha o arquivo .pitoku que você guardou. Antes de mudar qualquer coisa, o app mostra o que está nele.',
    select: 'Escolher o arquivo',
    selectAnother: 'Escolher outro arquivo',
    password: 'Senha da cópia',
    passwordHelp: 'A senha criada junto com esta cópia.',
    open: 'Abrir a cópia',
    opening: 'Conferindo a cópia…',
    check: 'Confira a cópia',
    madeOn: (day: string) => `Data da cópia: ${day}.`,
    summary: ({ nickname, entries, goals, supports }: DiarySummary) =>
      `Diário de ${nickname}, com ${count(entries, 'registro', 'registros')}, ${count(goals, 'meta', 'metas')} e ${count(supports, 'apoio', 'apoios')}.`,
    onThisDevice: 'Neste aparelho',
    leaves: 'Este diário sai para dar lugar ao da cópia. Os dois não se juntam.',
    wontOpen: 'Um diário que o app não consegue abrir.',
    leavesUnopened:
      'Ele sai para dar lugar ao da cópia, e o que só estava nele se perde. Saem também os arquivos temporários do app e a aparência escolhida em Ajustes.',
    replace: 'Trocar pelo diário da cópia',
    replacing: 'Trazendo a cópia…',
    restore: 'Usar este diário',
    keep: 'Manter o diário atual',
    keepCurrent: 'Não trocar',
    confirm: {
      title: 'Trocar o diário?',
      message: (nickname: string) =>
        `O diário de ${nickname} que está neste aparelho vai ser apagado, e não dá para desfazer.`,
      unopenable:
        'O diário que não abre vai ser apagado deste aparelho, e não dá para desfazer. Antes, o app tenta abrir mais uma vez.',
      replace: 'Apagar e trocar',
    },
    restored: {
      title: 'Diário restaurado',
      message: 'O diário da cópia está neste aparelho.',
    },
  },
  failures,
})
