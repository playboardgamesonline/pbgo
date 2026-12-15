import { directionOf, LOCALE_NAMES, localizedPath, SITE_LOCALES, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The same page in the other languages of the hub, each in its own words, in one quiet line at the foot of a page written in every language (About, the changelog): how a visitor, and a crawler, go from one
 * to the next (the `hreflang` of the head says the same to search engines). The page's own language is written and not linked.
 */
export function LanguageLinks({ path, locale }: { path: string; locale: SiteLocale }) {
  return (
    <nav aria-label="Languages" className="mx-auto flex max-w-3xl flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-foreground/60">
      {SITE_LOCALES.map((other) =>
        other === locale ? (
          <span key={other} lang={other} dir={directionOf(other)} aria-current="page" className="text-foreground">
            {LOCALE_NAMES[other]}
          </span>
        ) : (
          <a key={other} href={localizedPath(path, other)} hrefLang={other} lang={other} dir={directionOf(other)} className="underline-offset-4 hover:text-foreground hover:underline">
            {LOCALE_NAMES[other]}
          </a>
        ),
      )}
    </nav>
  )
}
