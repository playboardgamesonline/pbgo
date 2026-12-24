"use client"

import { useEffect, useId, useState } from "react"
import { usePathname } from "next/navigation"
import { useAccount } from "@pbgo/accounts/client"
import { ANALYTICS_ENABLED } from "@pbgo/analytics/config"
import { trackClient, useConsentSettled } from "@pbgo/analytics/client"
import { gameRequest } from "@pbgo/core/lib/api"
import { consentIn, NEWSLETTER_CONSENTS } from "@pbgo/core/lib/consents"
import { TERMS_LATER_MS, TERMS_REQUIRED_FROM } from "@pbgo/core/lib/terms"
import { TERMS_CHANGES } from "@pbgo/core/lib/terms-update-mail"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Checkbox } from "@pbgo/ui/platform/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Label } from "@pbgo/ui/platform/label"
import { toast } from "@pbgo/ui/platform/sonner"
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

type Ask = { version: string; due: boolean; required: boolean; newsletter: boolean }

/**
 * The window that asks a signed-in member to accept the new terms (`TERMS_VERSION`), on the pages of the hub (the layout mounts it once), never on a game's screen, on a page that is read or while a search runs, and after the cookie banner is
 * answered. It says what changes, leads to the two pages in a tab of their own and has one button to accept. Until the terms apply it can be put off for a day on this device (Later, Escape, a press outside); from then on it stays, with a way to
 * sign out or to delete the account. The newsletter is a question apart, in a box that starts unticked: accepting the terms never subscribes anybody. docs/accounts.md, "New terms".
 */
export function TermsUpdate() {
  const state = useAccount()
  const pathname = usePathname()
  const settled = useConsentSettled() || !ANALYTICS_ENABLED
  const searching = useQueue() !== null
  const locale = useCookieLocale()
  const boxId = useId()
  const member = state.status === "signed-in" ? state.account.id : null

  const [asked, setAsked] = useState<{ member: string; ask: Ask } | null>(null)
  const [closed, setClosed] = useState(false)
  const [newsletter, setNewsletter] = useState(false)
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
      const kept = await gameRequest<{ newsletter: boolean }>("/api/hub/terms", { method: "POST", body: JSON.stringify({ version: ask.version, newsletter, locale }) })
      trackClient("terms_accepted", { required: ask.required, newsletter: kept.newsletter })
      setClosed(true)
      if (newsletter && !kept.newsletter) toast.error(t.newsletterFailed)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : null)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && later()}>
      <DialogContent
        showCloseButton={false}
        lang={locale}
        dir={directionOf(locale)}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        // The window takes the focus and not its first control, which would be the newsletter's box
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{ask.required ? t.required : t.from(date)}</DialogDescription>
        </DialogHeader>
        <ul className="flex list-disc flex-col gap-2 ps-4 leading-relaxed marker:text-muted-foreground">
          <li>{emails}</li>
          <li>{changes}</li>
        </ul>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
          {[
            { href: "/terms", label: legal.termsOfUse },
            { href: "/privacy", label: legal.privacyPolicy },
          ].map(({ href, label }) => (
            <a key={href} href={hrefIn(href, locale)} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-foreground">
              {label}
            </a>
          ))}
          {ask.required && (
            <a href="/me/settings/account" className="underline underline-offset-4 hover:text-foreground">
              {t.deleteAccount}
            </a>
          )}
        </p>
        {ask.newsletter && (
          <div className="flex items-start gap-3 border-t border-border pt-5">
            <Checkbox id={boxId} checked={newsletter} onCheckedChange={(value) => setNewsletter(value === true)} disabled={pending} className="mt-0.5" />
            <Label htmlFor={boxId} className="block text-sm leading-snug font-normal text-muted-foreground">
              <span className="text-foreground">{t.optional}.</span> {consentIn(NEWSLETTER_CONSENTS, locale)}
            </Label>
          </div>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          {ask.required ? (
            <form action="/logout" method="post" className="contents">
              <Button type="submit" variant="ghost" disabled={pending}>
                {t.signOut}
              </Button>
            </form>
          ) : (
            <Button variant="ghost" onClick={later} disabled={pending}>
              {t.later}
            </Button>
          )}
          <Button onClick={accept} disabled={pending}>
            {pending && <Spinner />}
            {t.accept}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
