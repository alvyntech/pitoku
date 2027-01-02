// The terms that change with the place of the school. The language of the interface is another matter and
// is in src/locales. The content of each place is in src/regions.

export type Terms = {
  /** The name of the plan in this place. It is the one used in the sentences of the app. */
  plan: { acronym: string; name: string }
  /** How the place identifies the plan in titles, such as “PEI / PAEE”. */
  planLabel: string
  /** School roles whose name changes. Never the name of a person. */
  specialistTeacher: string
  supportStaff: string
}

export type Source = {
  name: string
  url: string
  /** The day someone read the page, in YYYY-MM-DD. */
  readOn: string
}

/** Where a help text came from. None is shown without it. */
export type Citation = {
  source: Source
  /** Where it is in the source, such as “art. 12”. */
  excerpt?: string
}

/** A word the family finds in the school papers. Not every one has an acronym. */
export type SchoolTerm = Citation & {
  acronym?: string
  name: string
  explanation: string
}

export type PublicService = Citation & {
  name: string
  explanation: string
  /** Phone numbers and other contacts, written to be useful even without internet. */
  contacts?: readonly string[]
  /** For when the service can be reached online. It may be the same address as the source. */
  site?: string
}

export type Region = {
  /** The value stored in the profile. From the first invited family on, it cannot change. */
  code: string
  place: string
  terms: Terms
  /**
   * The profile stores the position, not the text. So every region has the same number of grades, in the
   * same order.
   */
  grades: readonly string[]
  help: {
    terms: readonly SchoolTerm[]
    services: readonly PublicService[]
    /** Every source cited above, in the order they appear on the screen. */
    sources: readonly Source[]
  }
}
