"use client"

import { ArrowDown01Icon, Globe02Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { usePathname, useRouter } from "next/navigation"
import { setLanguage } from "@pbgo/accounts/set-language"
import { Button } from "@pbgo/ui/platform/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@pbgo/ui/platform/dropdown-menu"
import { LanguageFlag } from "@/components/language-flag"
import { directionOf, LOCALE_NAMES, localeOfPath, SITE_LOCALES, translatedPath, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The language of the site, at the foot of every page that has the footer (`SiteFooter`): one quiet button, a globe and the page's language in its own words, that opens a menu of the languages, each
 * with its flag (`LanguageFlag`, the settings' pictures) and its own name, the page's with a tick (the owner's pick, 2026-12-17, over a line of every name). A press keeps the choice for the visitor (the one
 * setter of `@pbgo/accounts`: the cookie the games read, and the account of a signed-in member) and leads to the same page in that language when it is written in it (`translatedPath`: About, the changelog,
 * a game's page in French); a page that has no version in it is drawn again where it is. A crawler finds the other languages in the `hreflang` of the head.
 */
export function LanguageLinks() {
  const pathname = usePathname()
  const router = useRouter()
  const { locale, path } = localeOfPath(pathname)
  const choose = (other: SiteLocale) => {
    if (other === locale) return
    const target = translatedPath(path, other)
    void setLanguage(other).then(() => {
      if (target) router.push(target)
      else router.refresh()
    })
  }
  return (
    <div className="flex justify-center px-5 pb-8">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" aria-label={`Language: ${LOCALE_NAMES[locale]}`} className="text-foreground/70">
            <HugeiconsIcon icon={Globe02Icon} strokeWidth={2} aria-hidden="true" />
            <span lang={locale} dir={directionOf(locale)}>
              {LOCALE_NAMES[locale]}
            </span>
            <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" className="min-w-52">
          {SITE_LOCALES.map((other) => (
            <DropdownMenuItem key={other} onSelect={() => choose(other)} aria-current={other === locale ? "true" : undefined}>
              <LanguageFlag language={other} />
              <span lang={other} dir={directionOf(other)}>
                {LOCALE_NAMES[other]}
              </span>
              {other === locale && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} aria-hidden="true" className="ml-auto size-4" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
