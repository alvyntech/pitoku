export const apagar = () => ({
  secao: 'Apagar tudo',
  resumo: 'Tira o diário deste aparelho e volta às boas-vindas. Antes, o app explica e pergunta.',
  abrir: 'Ver como apagar tudo',
  titulo: 'Apagar tudo',
  oQueSai: (apelido: string) =>
    `O diário de ${apelido} sai deste aparelho: perfil, metas, apoios, registros e revisões. Saem também a chave que protege o diário, os arquivos temporários do app e a aparência escolhida em Ajustes.`,
  semVolta: 'Não dá para desfazer, e nós também não conseguimos recuperar.',
  oQueFica:
    'O que você já salvou ou enviou para fora do app continua onde está, como uma cópia em uma pasta.',
  copiaAntes: 'Quer guardar uma cópia antes?',
  explicaCopia: 'Com a cópia e a senha dela, você pode trazer o diário de volta depois.',
  guardarCopia: 'Guardar uma cópia',
  apagar: 'Apagar tudo',
  manter: 'Manter o diário',
  naoComecou: 'Não foi possível apagar agora. Nada foi apagado. Tente de novo.',
  confirmar: {
    titulo: 'Apagar tudo agora?',
    mensagem: (apelido: string) =>
      `O diário de ${apelido} vai ser apagado deste aparelho, e não dá para desfazer.`,
  },
  apagando: 'Apagando…',
  apagado: {
    titulo: 'Tudo foi apagado',
    mensagem: 'O diário não está mais neste aparelho.',
  },
})
