import { isSpokenLanguage, spokenLanguageName } from "@pbgo/accounts"
import { Badge } from "@pbgo/ui/platform/badge"
import { LanguageFlag } from "@/components/language-flag"
import { EDIT_PROFILE_TEXTS } from "@/lib/i18n/edit-profile"
import type { SiteLocale } from "@/lib/i18n/locales"

/**
 * The languages a member speaks, as chips in the order they put them, each with its flag and its name in the language of the page, on the fill of the cards (`bg-card`) so that they match the sections around them, in a row with a margin of 4px all round, each with 12px of padding on its four sides and a corner as round as the flag's plus that padding (`rounded-2xl`). A code that is not a language of the list any more is left out, and nothing is drawn for a member who speaks none.
 */
export function LanguageChips({ languages, locale = "en", className }: { languages: readonly string[]; locale?: SiteLocale; className?: string }) {
  const codes = languages.filter(isSpokenLanguage)
  if (codes.length === 0) return null
  return (
    <ul aria-label={EDIT_PROFILE_TEXTS[locale].languages} className={className ?? "m-1 flex flex-wrap gap-2"}>
      {codes.map((code) => (
        <li key={code}>
          <Badge variant="secondary" className="ph-mask h-auto gap-2 rounded-2xl border-0 bg-card p-3 text-sm leading-4">
            <LanguageFlag language={code} allForms />
            {spokenLanguageName(code, locale)}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
