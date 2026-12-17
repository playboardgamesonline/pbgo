import type { LegalLocale } from "@/lib/legal-pages"

// The words of the frame of a legal page (`LegalView`), in each language its texts are written in (`LEGAL_LOCALES`). The texts themselves are `lib/legal/`, and the titles of the three pages are
// the footer's (`CHROME_TEXTS[locale].legal`), so that a page is named the same in its footer and in its head.

export type LegalWords = {
  /** The label of the side menu that lists the three pages. */
  legal: string
  /** The label of the list of the sections of the page. */
  onThisPage: string
  /** Before the day the text last changed: "Last updated 17 December 2026". */
  updated: string
  /** The title of the few lines at the top of a page that say the essentials. */
  inShort: string
  /** The line of a text that the owner has not validated yet. */
  draft: string
  /** The way of writing a day: the language's own. */
  dateLocale: string
}

export const LEGAL_WORDS: Record<LegalLocale, LegalWords> = {
  en: { legal: "Legal", onThisPage: "On this page", updated: "Last updated", inShort: "In short", draft: "Draft: this text may still change.", dateLocale: "en-GB" },
  fr: { legal: "Informations légales", onThisPage: "Sur cette page", updated: "Dernière mise à jour le", inShort: "En bref", draft: "Brouillon : ce texte peut encore changer.", dateLocale: "fr-FR" },
}

/** The day a text last changed, in the language of the page: "17 December 2026", "17 décembre 2026". */
export const legalDate = (iso: string, locale: LegalLocale) =>
  new Intl.DateTimeFormat(LEGAL_WORDS[locale].dateLocale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`))
