"use client"

import { useEffect, useId, useState } from "react"
import { usePathname } from "next/navigation"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useAccount } from "@pbgo/accounts/client"
import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { trackClient, useConsentSettled } from "@pbgo/analytics/client"
import { gameRequest } from "@pbgo/core/lib/api"
import { TERMS_LATER_MS, TERMS_REQUIRED_FROM } from "@pbgo/core/lib/terms"
import { TERMS_CHANGES } from "@pbgo/core/lib/terms-update-mail"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@pbgo/ui/platform/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { directionOf, hrefIn, localeOfPath } from "@/lib/i18n/locales"
import { useCookieLocale } from "@/lib/i18n/site-locale"
import { TERMS_UPDATE_TEXTS } from "@/lib/i18n/terms-update"
import { useQueue } from "@/lib/matchmaking"
import { quietPage } from "@/lib/quiet-pages"

/** The key of local storage that holds when this device answered "Later" (docs/legal.md names it). */
const LATER_KEY = "pbgo:terms-later"

function putOff(version: string): boolean {
  try {
    const [kept, at] = (window.localStorage.getItem(LATER_KEY) ?? "").split("|")
    return kept === version && Date.now() - Number(at) < TERMS_LATER_MS
  } catch {
    return false
  }
}

function keepLater(version: string): void {
  try {
    window.localStorage.setItem(LATER_KEY, `${version}|${Date.now()}`)
  } catch {
    // A browser that keeps nothing asks again on the next page load
  }
}

type Ask = { version: string; due: boolean; required: boolean }

/**
 * What asks a signed-in member to accept the new terms (`TERMS_VERSION`), on the pages of the hub (the layout mounts it once), never on a game's screen, on a page that is read or while a search runs, and after the cookie banner is answered.
 * Until the terms apply it is a small card in the bottom right corner, as the satisfaction question is: the page stays free, and Later (or Escape in the card) puts it off for a day on this device. From then on it is a small window that
 * stays, with a way to sign out or to delete the account. Both say the day, lead to the two pages in a tab of their own, unfold what changes and have two answers. Nothing is said of the newsletter: accepting the terms never subscribes
 * anybody. docs/accounts.md, "New terms".
 */
export function TermsUpdate() {
  const state = useAccount()
  const pathname = usePathname()
  const settled = useConsentSettled() || !ANALYTICS_ENABLED
  const searching = useQueue() !== null
  const locale = useCookieLocale()
  const titleId = useId()
  const member = state.status === "signed-in" ? state.account.id : null

  const [asked, setAsked] = useState<{ member: string; ask: Ask } | null>(null)
  const [closed, setClosed] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!member) return
    let current = true
    gameRequest<Ask>("/api/hub/terms").then(
      (ask) => {
        if (current && ask.due && (ask.required || !putOff(ask.version))) setAsked({ member, ask })
      },
      () => {
        // Not answered: the next page load asks again
      },
    )
    return () => {
      current = false
    }
  }, [member])

  const ask = asked && asked.member === member ? asked.ask : null
  if (!ask) return null

  const t = TERMS_UPDATE_TEXTS[locale]
  const { legal } = CHROME_TEXTS[locale]
  const { emails, changes } = TERMS_CHANGES[locale]
  const open = !closed && settled && !searching && !quietPage(localeOfPath(pathname).path)
  const date = new Date(TERMS_REQUIRED_FROM).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })

  function later() {
    if (!ask || ask.required || pending) return
    keepLater(ask.version)
    setClosed(true)
  }

  async function accept() {
    if (!ask) return
    setPending(true)
    setError(null)
    try {
      await gameRequest("/api/hub/terms", { method: "POST", body: JSON.stringify({ version: ask.version, locale }) })
      trackClient("terms_accepted", { required: ask.required })
      setClosed(true)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : null)
    } finally {
      setPending(false)
    }
  }

  if (!open) return null

  const link = "underline underline-offset-4 hover:text-foreground"
  const body = (
    <>
      <Collapsible className="mt-3 text-sm">
        <CollapsibleTrigger className="group flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          {t.changes}
          <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} className="size-4 transition-transform duration-fast group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-2 pt-2 text-muted-foreground">
          <p>{emails}</p>
          <p>{changes}</p>
        </CollapsibleContent>
      </Collapsible>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {[
          { href: "/terms", label: legal.termsOfUse },
          { href: "/privacy", label: legal.privacyPolicy },
        ].map(({ href, label }) => (
          <a key={href} href={hrefIn(href, locale)} target="_blank" rel="noopener" className={link}>
            {label}
          </a>
        ))}
        {ask.required && (
          <a href="/me/settings/account" className={link}>
            {t.deleteAccount}
          </a>
        )}
      </p>
      {error && (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="mt-4 flex gap-2 *:flex-1">
        {ask.required ? (
          <form action="/logout" method="post" className="flex">
            <Button type="submit" variant="secondary" disabled={pending} className="flex-1 rounded-nested">
              {t.signOut}
            </Button>
          </form>
        ) : (
          <Button variant="secondary" onClick={later} disabled={pending} className="rounded-nested">
            {t.later}
          </Button>
        )}
        <Button onClick={accept} disabled={pending} className="rounded-nested">
          {pending && <Spinner />}
          {t.accept}
        </Button>
      </div>
    </>
  )
  const surface = "platform w-[min(20rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto border glass nest-4xl/4 text-foreground shadow-float"

  if (ask.required) {
    return (
      <Dialog open>
        <DialogContent
          showCloseButton={false}
          lang={locale}
          dir={directionOf(locale)}
          className={`block ${surface}`}
          // The window takes the focus and not its first control
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
          }}
        >
          <DialogTitle className="font-heading text-sm text-balance">{t.title}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">{t.required}</DialogDescription>
          {body}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <section
      data-slot="terms-card"
      lang={locale}
      dir={directionOf(locale)}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === "Escape") later()
      }}
      className={`fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 animate-in duration-slow ease-standard fade-in-0 slide-in-from-bottom-4 max-sm:left-4 max-sm:w-auto sm:right-6 sm:bottom-6 ${surface}`}
    >
      <h2 id={titleId} className="font-heading text-sm text-balance">
        {t.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.from(date)}</p>
      {body}
    </section>
  )
}
