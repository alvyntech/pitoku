import Share from 'lucide-react-native/icons/share-2'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import type { SummaryPage } from '@/domain/summary-page'
import { pdfFileName } from '@/domain/summary'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { compartilharPdf } from './pdf'

/** Leva a folha da prévia, como ela está, para fora do aparelho. */
export function Compartilhar({ pagina }: { pagina: SummaryPage }) {
  const textos = useTextos().reuniao.pdf
  const [situacao, setSituacao] = useState<'parada' | 'gerando' | 'falhou'>('parada')
  const gerando = situacao === 'gerando'

  async function compartilhar() {
    setSituacao('gerando')
    try {
      await compartilharPdf(pagina, pdfFileName(new Date()))
      setSituacao('parada')
    } catch {
      setSituacao('falhou')
    }
  }

  return (
    <Card>
      <AppText>{textos.antes}</AppText>
      {situacao === 'falhou' && <ErrorMessage text={textos.falhou} />}
      <Button
        icon={Share}
        label={gerando ? textos.gerando : textos.compartilhar}
        busy={gerando}
        onPress={() => void compartilhar()}
      />
    </Card>
  )
}
