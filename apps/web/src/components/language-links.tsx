"use client"

import { usePathname, useRouter } from "next/navigation"
import { setLanguage } from "@pbgo/accounts/set-language"
import { directionOf, LOCALE_NAMES, localeOfPath, SITE_LOCALES, translatedPath, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The languages of the site in one quiet line, each in its own words, at the foot of every page that has the footer (`SiteFooter`). A press keeps the choice for the visitor (the one setter of
 * `@pbgo/accounts`: the cookie the games read, and the account of a signed-in member) and leads to the same page in that language when it is written in it (`translatedPath`: About, the changelog, a
 * game's page in French); a page that has no version in it is drawn again where it is. A written version is a plain link too, for the crawlers (the `hreflang` of the head says the same). The page's
 * own language is written and not linked.
 */
export function LanguageLinks() {
  const pathname = usePathname()
  const router = useRouter()
  const { locale, path } = localeOfPath(pathname)
  const choose = (other: SiteLocale) => {
    const target = translatedPath(path, other)
    void setLanguage(other).then(() => {
      if (target) router.push(target)
      else router.refresh()
    })
  }
  const style = "cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
  return (
    <nav aria-label="Languages" className="mx-auto flex max-w-3xl flex-wrap justify-center gap-x-4 gap-y-1 px-5 pb-8 text-sm text-foreground/60">
      {SITE_LOCALES.map((other) => {
        if (other === locale)
          return (
            <span key={other} lang={other} dir={directionOf(other)} aria-current="page" className="text-foreground">
              {LOCALE_NAMES[other]}
            </span>
          )
        const target = translatedPath(path, other)
        return target ? (
          <a
            key={other}
            href={target}
            hrefLang={other}
            lang={other}
            dir={directionOf(other)}
            className={style}
            onClick={(event) => {
              event.preventDefault()
              choose(other)
            }}
          >
            {LOCALE_NAMES[other]}
          </a>
        ) : (
          <button key={other} type="button" lang={other} dir={directionOf(other)} className={style} onClick={() => choose(other)}>
            {LOCALE_NAMES[other]}
          </button>
        )
      })}
    </nav>
  )
}
