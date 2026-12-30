"use client"

import { useMemo } from "react"
import { SPOKEN_LANGUAGES } from "@pbgo/accounts/language"
import { spokenLanguageName } from "@pbgo/accounts"
import { MultiSelect } from "@pbgo/ui/platform/multi-select"
import { LanguageFlag } from "@/components/language-flag"
import { EDIT_PROFILE_TEXTS } from "@/lib/i18n/edit-profile"
import type { SiteLocale } from "@/lib/i18n/locales"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** The languages a member can say they speak: the platform's, English once, each with its flag and its name in the language of the window, and the name it has in itself under it where that is another. */
const optionsIn = (locale: SiteLocale) =>
  SPOKEN_LANGUAGES.map(({ id, name }) => {
    const label = spokenLanguageName(id, locale)
    return { value: id, label, leading: <LanguageFlag language={id} allForms />, ...(name === label ? {} : { description: name }) }
  })

/**
 * The Languages spoken field of the Edit profile window: the languages the member picked stand as chips, each with a button that takes it away, and a button opens the list of the others with a search. Any number of the platform's languages can be picked, so no counter is said;
 * the chips keep the order in which they were picked, which is the order the profile shows them in.
 */
export function LanguagesField({ value, onChange, disabled }: { value: readonly string[]; onChange: (next: string[]) => void; disabled: boolean }) {
  const locale = useSiteLocale()
  const t = EDIT_PROFILE_TEXTS[locale]
  const options = useMemo(() => optionsIn(locale), [locale])
  return (
    <MultiSelect
      className="ph-mask"
      options={options}
      value={value}
      onValueChange={onChange}
      max={options.length}
      placeholder={t.addLanguage}
      searchPlaceholder={t.searchLanguages}
      empty={t.noLanguage}
      counter={() => ""}
      disabled={disabled}
      aria-label={t.languages}
    />
  )
}
