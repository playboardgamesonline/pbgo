"use client"

import { useSyncExternalStore } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { cn } from "@pbgo/ui/utils"
import { NotFoundDice } from "@/components/not-found-dice"
import { directionOf, hrefIn, localeOfPath, type SiteLocale } from "@/lib/i18n/locales"
import { NOT_FOUND_TEXTS } from "@/lib/i18n/not-found"
import { cookieLocale } from "@/lib/i18n/site-locale"
import { SITE_NAME } from "@/site"

/** The language of the address (`/fr/...`), else the one the device picked. */
function localeHere(): SiteLocale {
  const { locale } = localeOfPath(window.location.pathname)
  return locale === "en" ? cookieLocale() : locale
}

const subscribeNever = () => () => {}

/**
 * What the 404 shows, in the visitor's language: three dice that are thrown and make the number (`NotFoundDice`), what happened and the way to the games. The page is built once for every address, in English, and the browser puts it in the
 * language it finds (`localeHere`).
 * `bar`: it stands under the navbar of the site. Without one, the logo is at the top, and leads home.
 */
export function NotFoundMessage({ bar }: { bar: boolean }) {
  const locale = useSyncExternalStore(subscribeNever, localeHere, () => "en" as const)
  const t = NOT_FOUND_TEXTS[locale]
  return (
    <main
      lang={locale}
      dir={directionOf(locale)}
      data-full-bleed=""
      className={cn(
        "relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background px-gutter text-center [--die:min(18.5vw,18svh,11.5rem)]",
        bar ? "py-navbar [@media(max-height:30rem)]:pb-8" : "py-8",
      )}
    >
      {!bar && (
        <Link href={hrefIn("/", locale)} aria-label={SITE_NAME} className="absolute start-gutter top-gutter rounded-lg text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          <Logo className="h-10" />
        </Link>
      )}
      <NotFoundDice again={t.again} />
      <h1 className="display-title mt-[calc(var(--die)*0.4)] text-4xl text-balance break-keep sm:text-6xl [@media(max-height:30rem)]:text-4xl">{t.title}</h1>
      <p className="mt-4 max-w-md text-balance text-muted-foreground">{t.text}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href={hrefIn("/games", locale)}>{t.games}</Link>
      </Button>
    </main>
  )
}
