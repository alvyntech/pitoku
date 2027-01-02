import Share from 'lucide-react-native/icons/share-2'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import type { SummaryPage } from '@/domain/summary-page'
import { pdfFileName } from '@/domain/summary'
import { useTexts } from '@/features/region/RegionProvider'
import { sharePdf } from './pdf'

/** Leva a folha da prévia, como ela está, para fora do aparelho. */
export function SharePdf({ page }: { page: SummaryPage }) {
  const texts = useTexts().meeting.pdf
  const [status, setStatus] = useState<'idle' | 'generating' | 'failed'>('idle')
  const generating = status === 'generating'

  async function share() {
    setStatus('generating')
    try {
      await sharePdf(page, pdfFileName(new Date()))
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Card>
      <AppText>{texts.before}</AppText>
      {status === 'failed' && <ErrorMessage text={texts.failed} />}
      <Button
        icon={Share}
        label={generating ? texts.generating : texts.share}
        busy={generating}
        onPress={() => void share()}
      />
    </Card>
  )
}
