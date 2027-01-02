import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import type { AdjustedItem, AdjustedSummary } from '@/domain/summary-adjustments'
import type { PageSection } from '@/domain/summary-page'
import { useTexts } from '@/features/region/RegionProvider'

/** Um período longo pode ter centenas de itens. */
const PAGE_SIZE = 10

type Props = {
  section: AdjustedSummary['sections'][number]
  /** A mesma seção na folha. Não existe quando todos os itens foram escondidos. */
  pageSection: PageSection | undefined
  onEdit: (item: AdjustedItem) => void
  onHide: (id: string) => void
  onShow: (id: string) => void
  onRevert: (id: string) => void
}

export function SectionItems({ section, pageSection, onEdit, onHide, onShow, onRevert }: Props) {
  const { meeting } = useTexts()
  const colors = useColors()
  const [count, setCount] = useState(0)
  const { title, items } = section
  const texts = meeting.items

  return (
    <Card>
      <AppText variant="label" header>
        {title}
      </AppText>
      <AppText color="textSecondary">{texts.count(items.length)}</AppText>
      {items.slice(0, count).map((item) => {
        const { id, text, question, hidden, edit } = item
        const pageItem = pageSection?.items.find((other) => other.id === id)
        return (
          <View key={id} style={[styles.item, { borderColor: colors.separator }]}>
            <AppText color={hidden ? 'textSecondary' : 'text'}>{text}</AppText>
            {question !== null && <AppText color="textSecondary">{question}</AppText>}
            {hidden && <Tag text={texts.hidden} />}
            {edit === 'in_use' && <Tag text={texts.edited} />}
            {edit === 'stale' && <Tag tone="waiting" text={texts.stale} />}
            {!hidden && !pageItem && <Tag text={texts.offPage} />}
            {!hidden && pageItem?.truncated && <Tag text={texts.truncated} />}
            <View style={styles.actions}>
              {hidden ? (
                <Button
                  variant="text"
                  label={texts.show}
                  a11yLabel={texts.showA11yLabel(text)}
                  onPress={() => onShow(id)}
                />
              ) : (
                <>
                  <Button
                    variant="text"
                    label={texts.edit}
                    a11yLabel={texts.editA11yLabel(text)}
                    onPress={() => onEdit(item)}
                  />
                  <Button
                    variant="text"
                    label={texts.hide}
                    a11yLabel={texts.hideA11yLabel(text)}
                    onPress={() => onHide(id)}
                  />
                </>
              )}
              {edit === 'in_use' && (
                <Button
                  variant="text"
                  label={texts.revert}
                  a11yLabel={texts.revertA11yLabel(text)}
                  onPress={() => onRevert(id)}
                />
              )}
              {edit === 'stale' && (
                <Button
                  variant="text"
                  label={texts.checked}
                  a11yLabel={texts.checkedA11yLabel(text)}
                  onPress={() => onRevert(id)}
                />
              )}
            </View>
          </View>
        )
      })}
      {count > 0 && count < items.length && (
        <Button
          variant="secondary"
          label={texts.showMore}
          a11yLabel={texts.showMoreA11yLabel(title)}
          onPress={() => setCount(count + PAGE_SIZE)}
        />
      )}
      <Button
        variant={count > 0 ? 'text' : 'secondary'}
        label={count > 0 ? texts.collapse : texts.view}
        a11yLabel={count > 0 ? texts.collapseA11yLabel(title) : texts.viewA11yLabel(title)}
        onPress={() => setCount(count > 0 ? 0 : PAGE_SIZE)}
      />
    </Card>
  )
}

const styles = StyleSheet.create({
  item: { borderTopWidth: 1, paddingTop: SPACE.m, gap: SPACE.s },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
