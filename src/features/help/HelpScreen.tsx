import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { Citation } from '@/domain/region'
import { useRegion, useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { ExternalLink } from './ExternalLink'

/** Everything here ships with the app. The internet is only used when the family presses a link. */
export function HelpScreen() {
  const { region, texts } = useRegion()
  const { help } = texts
  const { terms, services, sources } = region.help

  return (
    <StackScreen title={help.title}>
      <Card>
        <AppText variant="label">{help.notice.title}</AppText>
        <AppText>{help.notice.text}</AppText>
      </Card>

      <Section title={help.terms.title} description={help.terms.description}>
        {terms.map(({ acronym, name, explanation, ...citation }) => (
          <Card key={name}>
            <AppText variant="label" header>
              {acronym ? `${acronym} · ${name}` : name}
            </AppText>
            <AppText>{explanation}</AppText>
            <CitationLine {...citation} />
          </Card>
        ))}
      </Section>

      <Section title={help.services.title} description={help.services.description}>
        {services.map(({ name, explanation, contacts, site, ...citation }) => (
          <Card key={name}>
            <AppText variant="label" header>
              {name}
            </AppText>
            <AppText>{explanation}</AppText>
            {contacts?.map((contact) => (
              <AppText key={contact}>{contact}</AppText>
            ))}
            <CitationLine {...citation} />
            {site && <ExternalLink label={help.services.open} destination={name} url={site} />}
          </Card>
        ))}
      </Section>

      <Section title={help.sources.title} description={help.sources.description}>
        {sources.map(({ name, url, readOn }) => (
          <Card key={url}>
            <AppText variant="label" header>
              {name}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {`${url.split('/')[2]}\n${help.checkedOn(readOn)}`}
            </AppText>
            <ExternalLink label={help.sources.open} destination={name} url={url} />
          </Card>
        ))}
      </Section>
    </StackScreen>
  )
}

function Section(props: { title: string; description: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="section" header>
        {props.title}
      </AppText>
      <AppText color="textSecondary">{props.description}</AppText>
      {props.children}
    </View>
  )
}

function CitationLine({ source, excerpt }: Citation) {
  const { help } = useTexts()

  return (
    <AppText variant="caption" color="textSecondary">
      {`${help.source(source.name, excerpt)} ${help.checkedOn(source.readOn)}`}
    </AppText>
  )
}

const styles = StyleSheet.create({
  section: { gap: SPACE.m, marginTop: SPACE.s },
})
