import type { Terms } from '@/domain/region'
import { help } from './help'
import { settings } from './settings'
import { erase } from './erase'
import { database } from './database'
import { onboarding } from './onboarding'
import { backup } from './backup'
import { dates } from './dates'
import { diary } from './diary'
import { today } from './today'
import { navigation } from './navigation'
import { plan } from './plan'
import { entry } from './entry'
import { summary } from './summary'
import { meeting } from './meeting'
import { weeklyReview } from './weeklyReview'
import { about } from './about'

// Uma linha por funcionalidade, em ordem alfabética.
export const ptBR = (terms: Terms) => ({
  help: help(terms),
  settings: settings(terms),
  erase: erase(),
  database: database(),
  onboarding: onboarding(terms),
  backup: backup(),
  dates: dates(),
  diary: diary(),
  today: today(),
  navigation: navigation(),
  plan: plan(terms),
  entry: entry(terms),
  summary: summary(terms),
  meeting: meeting(),
  weeklyReview: weeklyReview(),
  about: about(),
})
