import type { Termos } from '@/domain/localidade'

export const ajustes = ({ rotuloDoPlano }: Termos) => ({
  titulo: 'Ajustes',
  perfil: {
    secao: 'Perfil',
    apelido: (apelido: string) => `Apelido: ${apelido}`,
    mudarApelido: 'Mudar o apelido',
    faltaApelido: 'Escreva um apelido para guardar.',
    guardar: 'Guardar apelido',
    guardando: 'Guardando…',
    naoGuardouApelido:
      'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
    ano: (ano: string) => `Ano escolar: ${ano}`,
    mudarAno: 'Mudar o ano escolar',
    naoGuardouAno: 'Não foi possível guardar o ano agora. Ele continua como estava. Tente de novo.',
    localidade: (lugar: string) => `Lugar da escola: ${lugar} · ${rotuloDoPlano}`,
    explicaLocalidade: (lugar: string) =>
      `Esta versão do Pitoku só tem os termos e a ajuda deste lugar: ${lugar}.`,
  },
  aparencia: {
    secao: 'Aparência e movimento',
    tema: 'Modo claro ou escuro',
    temas: { sistema: 'Como no aparelho', claro: 'Sempre claro', escuro: 'Sempre escuro' },
    movimento: 'Movimento',
    movimentos: {
      sistema: {
        rotulo: 'Como no aparelho',
        ajuda: 'Se o aparelho estiver com movimento reduzido, o Pitoku também fica.',
      },
      reduzido: { rotulo: 'Reduzido', ajuda: 'As telas trocam sem animação.' },
    },
    letra: 'O tamanho da letra segue o que você escolheu nos ajustes do aparelho.',
    semSomNemAviso: 'O Pitoku não toca som e não envia notificações.',
    naoGuardou:
      'A mudança vale agora, mas não foi possível guardar. Ela pode se perder quando o app fechar.',
  },
})
