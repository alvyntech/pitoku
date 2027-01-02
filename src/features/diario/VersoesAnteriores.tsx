import Clock3 from 'lucide-react-native/icons/clock-3'
import History from 'lucide-react-native/icons/history'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import type { IsoDate } from '@/domain/date'
import type { EntryVersion } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Fatos } from './Fatos'

type Props = {
  versoes: EntryVersion[]
  /** O texto do apoio, pelo id. */
  apoioDe: (id: string | null) => string | null
  hoje: IsoDate
}

/** Como o registro estava antes de cada edição, da mais recente para a mais antiga. */
export function VersoesAnteriores({ versoes, apoioDe, hoje }: Props) {
  const { diary: diario, entry: registro, dates: datas } = useTextos()
  const textos = diario.entry
  const [aberta, setAberta] = useState(false)

  if (versoes.length === 0) return null

  return (
    <>
      <Button
        variant="text"
        icon={History}
        label={aberta ? textos.hideVersions : textos.showVersions(versoes.length)}
        onPress={() => setAberta(!aberta)}
      />
      {aberta && (
        <>
          <AppText variant="section" header>
            {textos.versions}
          </AppText>
          {versoes.map(({ id, changedAt: alteradoEm, data: dados }) => (
            <Card key={id}>
              <AppText variant="label" header>
                {textos.until(datas.withTime(alteradoEm, hoje))}
              </AppText>
              <AppText>{registro.types[dados.type].title}</AppText>
              <Fatos dados={dados} apoio={apoioDe(dados.supportId)} hoje={hoje} />
              {dados.waiting && <Tag tone="waiting" icon={Clock3} text={registro.waiting} />}
            </Card>
          ))}
        </>
      )}
    </>
  )
}
