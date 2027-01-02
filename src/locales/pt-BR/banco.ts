import type { OpenFailure } from '@/data/database/opening'

interface TextoDaFalha {
  titulo: string
  paragrafos: string[]
}

// Fala só da falha. Depois de Apagar tudo e reabrir o app, “Nada foi apagado” seria falso.
const NAO_APAGOU = 'Esta falha não apagou nada.'
const JA_APAGOU = 'Tudo foi apagado, como você pediu. Falta só começar um diário novo.'

const falhas = (oQueApagou: string): Record<OpenFailure, TextoDaFalha> => ({
  'secure-store-unavailable': {
    titulo: 'Não foi possível ler a chave do diário',
    paragrafos: [
      'O diário é protegido por uma chave guardada no cofre do aparelho, e o cofre não respondeu agora.',
      oQueApagou,
      'Desbloqueie o aparelho e tente de novo. Se continuar, reinicie o aparelho.',
    ],
  },
  'missing-key': {
    titulo: 'O diário está aqui, mas sem a chave',
    paragrafos: [
      'A chave que abre o diário fica só no aparelho em que ele foi criado. Ela pode faltar depois de restaurar um backup ou trocar de aparelho.',
      oQueApagou,
      'Se você ainda tem o aparelho antigo, o diário continua abrindo por lá.',
    ],
  },
  'unreadable-database': {
    titulo: 'Não foi possível abrir o diário',
    paragrafos: [
      'O app não conseguiu abrir ou criar o arquivo do diário neste aparelho.',
      oQueApagou,
      'Veja se há espaço livre no aparelho. Depois feche o app, abra de novo e tente outra vez.',
    ],
  },
  'update-failed': {
    titulo: 'Não foi possível preparar o diário',
    paragrafos: [
      'A chave abriu o diário, mas o app não conseguiu prepará-lo para esta versão. O que está nele não mudou.',
      oQueApagou,
      'Veja se há espaço livre no aparelho e tente de novo. Se continuar, instale a versão mais recente do Pitoku.',
    ],
  },
  'newer-database': {
    titulo: 'O diário precisa da versão mais nova do app',
    paragrafos: [
      'Este diário foi guardado por uma versão mais nova do Pitoku, e esta não sabe ler tudo o que está nele.',
      oQueApagou,
      'Instale a versão mais recente do Pitoku para abrir o diário.',
    ],
  },
  'erase-incomplete': {
    titulo: 'Falta terminar de apagar',
    paragrafos: [
      'Uma parte do que o app guardou ainda está neste aparelho.',
      'Tente de novo. Se continuar, feche o app e abra outra vez: ele termina de apagar antes de começar um diário novo.',
    ],
  },
  'readable-file': {
    titulo: 'O arquivo do diário está sem proteção',
    paragrafos: [
      'O app encontrou neste aparelho um arquivo do diário que não está cifrado. Por isso, não vai abrir esse arquivo nem guardar nada nele.',
      oQueApagou,
    ],
  },
  unencrypted: {
    titulo: 'Esta versão do app não protege o diário',
    paragrafos: [
      'O app não conseguiu confirmar que o diário fica cifrado. Por isso, não vai guardar nada.',
      oQueApagou,
      'Instale a versão mais recente do Pitoku.',
    ],
  },
})

export const banco = () => ({
  tentarDeNovo: 'Tentar de novo',
  tentando: 'Tentando…',
  falhas: falhas(NAO_APAGOU),
  falhasDepoisDeApagar: falhas(JA_APAGOU),
  copiaEmEspera:
    'A cópia que você escolheu está pronta para entrar. Toque em Tentar de novo. Se o app fechar antes, escolha o arquivo outra vez nas boas-vindas.',
  seNaoAbrir: 'Se continuar sem abrir',
  saidas:
    'Você pode trazer uma cópia que guardou ou começar um diário novo. Nos dois casos, o diário que não abre sai deste aparelho. Antes, o app explica e pergunta.',
  trazerCopia: 'Trazer uma cópia',
  recomecar: {
    titulo: 'Começar de novo',
    oQueSai:
      'O diário que não abre sai deste aparelho. Saem também a chave guardada no cofre, se houver, os arquivos temporários do app e a aparência escolhida em Ajustes.',
    semVolta:
      'Não dá para desfazer. Sem uma cópia, ninguém consegue recuperar o que está nele, nem nós.',
    comCopia:
      'Se você guardou uma cópia, feche aqui e escolha Trazer uma cópia. Uma cópia guardada fora do app continua onde está.',
    apagar: 'Apagar e começar de novo',
    confirmar: {
      titulo: 'Apagar o diário que não abre?',
      mensagem:
        'Ele vai ser apagado deste aparelho, e não dá para desfazer. Antes, o app tenta abrir mais uma vez.',
      manter: 'Não apagar',
    },
  },
  voltouAAbrir: {
    titulo: 'O diário abriu',
    mensagem: 'O app tentou mais uma vez e conseguiu. Nada foi apagado nem trocado.',
  },
  copiaNaoEntrou: {
    titulo: 'A cópia não entrou',
    mensagem:
      'O diário que não abria já saiu, mas não foi possível pôr o da cópia no lugar. O arquivo da cópia continua onde você guardou. Toque em “Já tenho uma cópia” para tentar de novo.',
  },
})
