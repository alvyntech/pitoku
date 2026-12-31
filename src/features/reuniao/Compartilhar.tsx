import Share from 'lucide-react-native/icons/share-2'
import { useState } from 'react'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import type { PaginaDoResumo } from '@/domain/pagina-do-resumo'
import { nomeDoPdf } from '@/domain/resumo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { compartilharPdf } from './pdf'

/** Leva a folha da prévia, como ela está, para fora do aparelho. */
export function Compartilhar({ pagina }: { pagina: PaginaDoResumo }) {
  const textos = useTextos().reuniao.pdf
  const [situacao, setSituacao] = useState<'parada' | 'gerando' | 'falhou'>('parada')
  const gerando = situacao === 'gerando'

  async function compartilhar() {
    setSituacao('gerando')
    try {
      await compartilharPdf(pagina, nomeDoPdf(new Date()))
      setSituacao('parada')
    } catch {
      setSituacao('falhou')
    }
  }

  return (
    <Cartao>
      <Texto>{textos.antes}</Texto>
      {situacao === 'falhou' && <MensagemDeErro texto={textos.falhou} />}
      <Botao
        icone={Share}
        rotulo={gerando ? textos.gerando : textos.compartilhar}
        ocupado={gerando}
        aoTocar={() => void compartilhar()}
      />
    </Cartao>
  )
}
