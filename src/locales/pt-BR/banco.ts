import type { FalhaAoAbrir } from '@/data/banco/abertura'

interface TextoDaFalha {
  titulo: string
  paragrafos: string[]
}

const NADA_FOI_APAGADO = 'Nada foi apagado.'

const falhas: Record<FalhaAoAbrir, TextoDaFalha> = {
  'cofre-indisponivel': {
    titulo: 'Não foi possível ler a chave do diário',
    paragrafos: [
      'O diário é protegido por uma chave guardada no cofre do aparelho, e o cofre não respondeu agora.',
      NADA_FOI_APAGADO,
      'Desbloqueie o aparelho e tente de novo. Se continuar, reinicie o aparelho.',
    ],
  },
  'chave-ausente': {
    titulo: 'O diário está aqui, mas sem a chave',
    paragrafos: [
      'A chave que abre o diário fica só no aparelho em que ele foi criado. Ela pode faltar depois de restaurar um backup ou trocar de aparelho.',
      NADA_FOI_APAGADO,
      'Se você ainda tem o aparelho antigo, o diário continua abrindo por lá.',
    ],
  },
  'banco-ilegivel': {
    titulo: 'Não foi possível abrir o diário',
    paragrafos: [
      'O app não conseguiu abrir ou criar o arquivo do diário neste aparelho.',
      NADA_FOI_APAGADO,
      'Feche o app, abra de novo e tente outra vez.',
    ],
  },
  'banco-mais-novo': {
    titulo: 'O diário precisa da versão mais nova do app',
    paragrafos: [
      'Este diário foi guardado por uma versão mais nova do Pitoku, e esta não sabe ler tudo o que está nele.',
      NADA_FOI_APAGADO,
      'Instale a versão mais recente do Pitoku para abrir o diário.',
    ],
  },
  'apagar-incompleto': {
    titulo: 'Falta terminar de apagar',
    paragrafos: [
      'Uma parte do que o app guardou ainda está neste aparelho.',
      'Tente de novo. Se continuar, feche o app e abra outra vez: ele termina de apagar antes de começar um diário novo.',
    ],
  },
  'arquivo-legivel': {
    titulo: 'O arquivo do diário está sem proteção',
    paragrafos: [
      'O app encontrou neste aparelho um arquivo do diário que não está cifrado. Por isso, não vai abrir esse arquivo nem guardar nada nele.',
      NADA_FOI_APAGADO,
    ],
  },
  'sem-cifra': {
    titulo: 'Esta versão do app não protege o diário',
    paragrafos: [
      'O app não conseguiu confirmar que o diário fica cifrado. Por isso, não vai guardar nada.',
      NADA_FOI_APAGADO,
      'Instale a versão mais recente do Pitoku.',
    ],
  },
}

export const banco = () => ({
  tentarDeNovo: 'Tentar de novo',
  tentando: 'Tentando…',
  falhas,
})
