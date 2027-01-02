import type { OpenFailure } from '@/data/database/opening'

interface FailureText {
  title: string
  paragraphs: string[]
}

// Speaks only of the failure. After Apagar tudo and reopening the app, “Nada foi apagado” would be false.
const NOTHING_ERASED = 'Esta falha não apagou nada.'
const ALREADY_ERASED = 'Tudo foi apagado, como você pediu. Falta só começar um diário novo.'

const failures = (whatWasErased: string): Record<OpenFailure, FailureText> => ({
  'secure-store-unavailable': {
    title: 'Não foi possível ler a chave do diário',
    paragraphs: [
      'O diário é protegido por uma chave guardada no cofre do aparelho, e o cofre não respondeu agora.',
      whatWasErased,
      'Desbloqueie o aparelho e tente de novo. Se continuar, reinicie o aparelho.',
    ],
  },
  'missing-key': {
    title: 'O diário está aqui, mas sem a chave',
    paragraphs: [
      'A chave que abre o diário fica só no aparelho em que ele foi criado. Ela pode faltar depois de restaurar um backup ou trocar de aparelho.',
      whatWasErased,
      'Se você ainda tem o aparelho antigo, o diário continua abrindo por lá.',
    ],
  },
  'unreadable-database': {
    title: 'Não foi possível abrir o diário',
    paragraphs: [
      'O app não conseguiu abrir ou criar o arquivo do diário neste aparelho.',
      whatWasErased,
      'Veja se há espaço livre no aparelho. Depois feche o app, abra de novo e tente outra vez.',
    ],
  },
  'update-failed': {
    title: 'Não foi possível preparar o diário',
    paragraphs: [
      'A chave abriu o diário, mas o app não conseguiu prepará-lo para esta versão. O que está nele não mudou.',
      whatWasErased,
      'Veja se há espaço livre no aparelho e tente de novo. Se continuar, instale a versão mais recente do Pitoku.',
    ],
  },
  'newer-database': {
    title: 'O diário precisa da versão mais nova do app',
    paragraphs: [
      'Este diário foi guardado por uma versão mais nova do Pitoku, e esta não sabe ler tudo o que está nele.',
      whatWasErased,
      'Instale a versão mais recente do Pitoku para abrir o diário.',
    ],
  },
  'erase-incomplete': {
    title: 'Falta terminar de apagar',
    paragraphs: [
      'Uma parte do que o app guardou ainda está neste aparelho.',
      'Tente de novo. Se continuar, feche o app e abra outra vez: ele termina de apagar antes de começar um diário novo.',
    ],
  },
  'readable-file': {
    title: 'O arquivo do diário está sem proteção',
    paragraphs: [
      'O app encontrou neste aparelho um arquivo do diário que não está cifrado. Por isso, não vai abrir esse arquivo nem guardar nada nele.',
      whatWasErased,
    ],
  },
  unencrypted: {
    title: 'Esta versão do app não protege o diário',
    paragraphs: [
      'O app não conseguiu confirmar que o diário fica cifrado. Por isso, não vai guardar nada.',
      whatWasErased,
      'Instale a versão mais recente do Pitoku.',
    ],
  },
})

export const database = () => ({
  retry: 'Tentar de novo',
  retrying: 'Tentando…',
  failures: failures(NOTHING_ERASED),
  failuresAfterErase: failures(ALREADY_ERASED),
  pendingBackup:
    'A cópia que você escolheu está pronta para entrar. Toque em Tentar de novo. Se o app fechar antes, escolha o arquivo outra vez nas boas-vindas.',
  ifItWontOpen: 'Se continuar sem abrir',
  waysOut:
    'Você pode trazer uma cópia que guardou ou começar um diário novo. Nos dois casos, o diário que não abre sai deste aparelho. Antes, o app explica e pergunta.',
  restoreBackup: 'Trazer uma cópia',
  startOver: {
    title: 'Começar de novo',
    whatGoes:
      'O diário que não abre sai deste aparelho. Saem também a chave guardada no cofre, se houver, os arquivos temporários do app e a aparência escolhida em Ajustes.',
    noWayBack:
      'Não dá para desfazer. Sem uma cópia, ninguém consegue recuperar o que está nele, nem nós.',
    withBackup:
      'Se você guardou uma cópia, feche aqui e escolha Trazer uma cópia. Uma cópia guardada fora do app continua onde está.',
    erase: 'Apagar e começar de novo',
    confirm: {
      title: 'Apagar o diário que não abre?',
      message:
        'Ele vai ser apagado deste aparelho, e não dá para desfazer. Antes, o app tenta abrir mais uma vez.',
      keep: 'Não apagar',
    },
  },
  opensAgain: {
    title: 'O diário abriu',
    message: 'O app tentou mais uma vez e conseguiu. Nada foi apagado nem trocado.',
  },
  restoreFailed: {
    title: 'A cópia não entrou',
    message:
      'O diário que não abria já saiu, mas não foi possível pôr o da cópia no lugar. O arquivo da cópia continua onde você guardou. Toque em “Já tenho uma cópia” para tentar de novo.',
  },
})
