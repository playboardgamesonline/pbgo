import type { SiteLocale } from "./locales"

/** The forms of a word by the plural rule of a language (`Intl.PluralRules`): English and French need `one` and `other`, Russian `few` and `many` too, Chinese, Japanese and Korean `other` alone. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

const RULES = new Map<SiteLocale, Intl.PluralRules>()

/** The form of a word that goes with the number `count` in a language: `plural("ru", 3, { one: "игрок", few: "игрока", many: "игроков", other: "игрока" })` is "игрока". */
export function plural(locale: SiteLocale, count: number, forms: PluralForms): string {
  let rules = RULES.get(locale)
  if (!rules) {
    rules = new Intl.PluralRules(locale)
    RULES.set(locale, rules)
  }
  return forms[rules.select(count)] ?? forms.other
}
