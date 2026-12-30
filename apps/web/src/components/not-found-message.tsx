"use client"

import { useSyncExternalStore } from "react"
import { HoverLink as Link } from "@/components/hover-link"
import { Button } from "@pbgo/ui/platform/button"
import { hrefIn, localeOfPath, type SiteLocale } from "@/lib/i18n/locales"
import { NOT_FOUND_TEXTS } from "@/lib/i18n/not-found"
import { cookieLocale } from "@/lib/i18n/site-locale"

/** The language of the address (`/fr/...`), else the one the device picked. */
function localeHere(): SiteLocale {
  const { locale } = localeOfPath(window.location.pathname)
  return locale === "en" ? cookieLocale() : locale
}

const subscribeNever = () => () => {}

/** What the 404 says, in the visitor's language: the page is built once for every address, in English, and the browser puts it in the language it finds (`localeHere`). */
export function NotFoundMessage() {
  const locale = useSyncExternalStore(subscribeNever, localeHere, () => "en" as const)
  const t = NOT_FOUND_TEXTS[locale]
  return (
    <main lang={locale} className="flex min-h-svh flex-col items-center justify-center gap-4 px-gutter text-center">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="font-heading text-3xl">{t.title}</h1>
      <p className="max-w-md text-muted-foreground">{t.text}</p>
      <Button asChild>
        <Link href={hrefIn("/games", locale)}>{t.games}</Link>
      </Button>
    </main>
  )
}
