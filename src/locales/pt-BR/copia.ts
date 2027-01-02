import type { BackupFailure, DiarySummary } from '@/domain/backup'

const NADA_MUDOU = 'Nada mudou neste aparelho.'

const falhas: Record<BackupFailure | 'nao-leu' | 'nao-trocou', string> = {
  'not-a-backup': `Este arquivo não é uma cópia do Pitoku. Procure um que termine em .pitoku. ${NADA_MUDOU}`,
  incomplete: `Falta uma parte deste arquivo. Se ele veio por mensagem ou por cabo, envie de novo e tente outra vez. ${NADA_MUDOU}`,
  newer: `Esta cópia foi feita por uma versão mais nova do Pitoku. Atualize o app e tente de novo. ${NADA_MUDOU}`,
  'wont-open': `A senha não abriu esta cópia. Confira maiúsculas, espaços e acentos. Se a senha for essa mesma, o arquivo pode ter sido alterado. ${NADA_MUDOU}`,
  damaged: `O conteúdo desta cópia está danificado, e ela não pode ser usada. Se você tiver outra, tente com ela. ${NADA_MUDOU}`,
  'nao-leu': `Não foi possível ler a cópia agora. Tente de novo. ${NADA_MUDOU}`,
  'nao-trocou': `Não foi possível trazer a cópia agora. Tente de novo. ${NADA_MUDOU}`,
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export const copia = () => ({
  secao: 'Cópia do diário',
  descricao:
    'O diário fica só neste aparelho. Uma cópia protegida por senha é o único jeito de levar o diário para outro celular ou de recuperar o que está nele.',
  abrirGuardar: 'Guardar uma cópia',
  abrirTrazer: 'Trazer uma cópia',
  mostrarSenha: 'Mostrar a senha',
  esconderSenha: 'Esconder a senha',
  guardar: {
    titulo: 'Guardar uma cópia',
    descricao:
      'A cópia é um arquivo com o diário inteiro, como ele está hoje. Sem a senha, ninguém lê o que está nele.',
    semRecuperacao:
      'A senha não pode ser recuperada, nem por nós. Sem ela, a cópia não abre. Anote em um lugar seguro.',
    foraDoAparelho:
      'Guarde o arquivo fora deste aparelho. Se o celular se perder ou o app for apagado, só a cópia traz o diário de volta.',
    senha: 'Crie uma senha para a cópia',
    ajudaDaSenha:
      'Pelo menos 10 caracteres. Três ou quatro palavras que só você juntaria funcionam bem.',
    repetir: 'Escreva a senha de novo',
    senhaCurta: 'Use pelo menos 10 caracteres.',
    senhaDiferente: 'As duas senhas estão diferentes.',
    criar: 'Criar a cópia',
    criando: 'Protegendo a cópia…',
    naoCriou: 'Não foi possível criar a cópia agora. O diário continua igual. Tente de novo.',
    pronta: 'A cópia está pronta',
    salva: 'A cópia está na pasta escolhida',
    ondeGuardar:
      'Escolha onde guardar o arquivo. Sem isso, a cópia se perde quando você sair desta tela.',
    salvarEmPasta: 'Salvar em uma pasta',
    compartilhar: 'Compartilhar',
    compartilharOuSalvar: 'Compartilhar ou salvar',
    naoEntregou: 'Não foi possível guardar o arquivo aí. Tente de novo ou escolha outro lugar.',
  },
  trazer: {
    titulo: 'Trazer uma cópia',
    descricao:
      'Escolha o arquivo .pitoku que você guardou. Antes de mudar qualquer coisa, o app mostra o que está nele.',
    escolher: 'Escolher o arquivo',
    escolherOutro: 'Escolher outro arquivo',
    senha: 'Senha da cópia',
    ajudaDaSenha: 'A senha criada junto com esta cópia.',
    abrir: 'Abrir a cópia',
    abrindo: 'Conferindo a cópia…',
    conferir: 'Confira a cópia',
    feitaEm: (dia: string) => `Data da cópia: ${dia}.`,
    resumo: ({
      nickname: apelido,
      entries: registros,
      goals: metas,
      supports: apoios,
    }: DiarySummary) =>
      `Diário de ${apelido}, com ${contar(registros, 'registro', 'registros')}, ${contar(metas, 'meta', 'metas')} e ${contar(apoios, 'apoio', 'apoios')}.`,
    nesteAparelho: 'Neste aparelho',
    vaiSair: 'Este diário sai para dar lugar ao da cópia. Os dois não se juntam.',
    naoAbre: 'Um diário que o app não consegue abrir.',
    vaiSairSemAbrir:
      'Ele sai para dar lugar ao da cópia, e o que só estava nele se perde. Saem também os arquivos temporários do app e a aparência escolhida em Ajustes.',
    trocar: 'Trocar pelo diário da cópia',
    trocando: 'Trazendo a cópia…',
    restaurar: 'Usar este diário',
    manter: 'Manter o diário atual',
    naoTrocar: 'Não trocar',
    confirmar: {
      titulo: 'Trocar o diário?',
      mensagem: (apelido: string) =>
        `O diário de ${apelido} que está neste aparelho vai ser apagado, e não dá para desfazer.`,
      semAbrir:
        'O diário que não abre vai ser apagado deste aparelho, e não dá para desfazer. Antes, o app tenta abrir mais uma vez.',
      trocar: 'Apagar e trocar',
    },
    restaurada: {
      titulo: 'Diário restaurado',
      mensagem: 'O diário da cópia está neste aparelho.',
    },
  },
  falhas,
})
