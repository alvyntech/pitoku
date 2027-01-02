import type { Terms } from '@/domain/region'

export const settings = ({ planLabel }: Terms) => ({
  title: 'Ajustes',
  profile: {
    section: 'Perfil',
    nickname: (nickname: string) => `Apelido: ${nickname}`,
    changeNickname: 'Mudar o apelido',
    nicknameMissing: 'Escreva um apelido para guardar.',
    save: 'Guardar apelido',
    saving: 'Guardando…',
    saveNicknameFailed:
      'Não foi possível guardar agora. O que você escreveu continua aqui. Tente de novo.',
    grade: (grade: string) => `Ano escolar: ${grade}`,
    changeGrade: 'Mudar o ano escolar',
    saveGradeFailed:
      'Não foi possível guardar o ano agora. Ele continua como estava. Tente de novo.',
    region: (place: string) => `Lugar da escola: ${place} · ${planLabel}`,
    regionExplanation: (place: string) =>
      `Esta versão do Pitoku só tem os termos e a ajuda deste lugar: ${place}.`,
  },
  appearance: {
    section: 'Aparência e movimento',
    theme: 'Modo claro ou escuro',
    themes: { system: 'Como no aparelho', light: 'Sempre claro', dark: 'Sempre escuro' },
    motion: 'Movimento',
    motions: {
      system: {
        label: 'Como no aparelho',
        help: 'Se o aparelho estiver com movimento reduzido, o Pitoku também fica.',
      },
      reduced: { label: 'Reduzido', help: 'As telas trocam sem animação.' },
    },
    textSize: 'O tamanho da letra segue o que você escolheu nos ajustes do aparelho.',
    noSoundOrNotices: 'O Pitoku não toca som e não envia notificações.',
    saveFailed:
      'A mudança vale agora, mas não foi possível guardar. Ela pode se perder quando o app fechar.',
  },
})
