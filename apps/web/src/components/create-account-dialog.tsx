"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { signInWith } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { tablePath } from "@pbgo/core/lib/site-url"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { CoverDrift } from "@pbgo/ui/platform/cover-drift"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Logo } from "@pbgo/ui/platform/logo"
import { dropDraft, goOnAsGuest, keepDraft, wentOnAsGuest, type TableDraft, type TableJoin } from "@/lib/table-ask"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useSearchIndex } from "@/lib/search-index"
import { AcceptTerms } from "./accept-terms"
import { useEmailWayIn } from "./email-way-in"
import { ProviderRow } from "./provider-row"

// The window that a guest who opens a table (2026-12-25, the owner's ask) or joins one (2026-12-26) gets first: it offers an account, with an e-mail address (`useEmailWayIn`: a code signs in a member and makes the account of a newcomer, so nobody is asked which they are) or a provider, and says what it is for, and, to the one who opens a table, that the people they invite need none. It is an offer: "Continue as a guest" leads to the nickname and the picture of a guest (`useSitDown`), then to the table, and the visitor is not
// asked again in this tab. The Play search never asks. Every way out is counted (`table_account_asked`), to decide later whether a table should need an account. The table is kept while they are away (`keepDraft`): `TableCreator` opens it, or `useJoinTable` sits them down at it, when they are back.

/** A table that is asked for: the one they set, to open, or the one they join. */
type Asked = TableDraft | TableJoin

const actionOf = (table: Asked) => ("join" in table ? "join" : "create")

/** `ask(table)` answers whether the visitor may go on to it now: "go" at once for a visitor who is not asked, "guest" once they chose to go on as one; null when they close the window (or leave for a provider, which never answers). `providers` null: there are no accounts here, nobody is asked. */
export function useAccountAsk(slug: string, signedIn: boolean, providers: readonly AnyProvider[] | null) {
  const [asked, setAsked] = useState<{ table: Asked; answer: (answer: "guest" | null) => void } | null>(null)

  const ask = useCallback(
    (table: Asked): Promise<"go" | "guest" | null> => {
      if (signedIn || providers === null || wentOnAsGuest()) return Promise.resolve("go")
      trackClient("table_account_asked", { game: slug, action: actionOf(table), step: "shown" })
      return new Promise((answer) => setAsked({ table, answer }))
    },
    [slug, signedIn, providers],
  )

  const close = (step: "guest" | "closed") => {
    if (!asked) return
    trackClient("table_account_asked", { game: slug, action: actionOf(asked.table), step })
    if (step === "guest") goOnAsGuest()
    // A table kept for a sign-up that is given up (the window closed at the code) must not open, or be joined, by itself later
    else dropDraft()
    asked.answer(step === "guest" ? step : null)
    setAsked(null)
  }

  const dialog = (
    <Dialog open={asked !== null} onOpenChange={(open) => !open && close("closed")}>
      {asked && <AccountOffer slug={slug} table={asked.table} providers={providers ?? []} onGuest={() => close("guest")} />}
    </Dialog>
  )
  return { ask, dialog }
}

function AccountOffer({ slug, table, providers, onGuest }: { slug: string; table: Asked; providers: readonly AnyProvider[]; onGuest: () => void }) {
  const t = useGamePageTexts()
  const locale = useSiteLocale()
  const joins = "join" in table
  // Where they come back to: the page they are on, or, from a list of tables of every game, the page of the table they join, which sits them down at it
  const here = window.location.pathname
  const next = joins && !here.split("/").includes(slug) ? tablePath(slug, table.join) : here
  // The covers of the games that can be played now, behind the head of the window: what the search has already asked for, or asks for once it is open
  const games = useSearchIndex(locale)
  const covers = useMemo(() => (games ?? []).flatMap((game) => (game.live && game.pictureFills && game.picture ? [game.picture] : [])), [games])
  const [provider, setProvider] = useState<AnyProvider | null>(null)
  const [error, setError] = useState<string | null>(null)

  // A visitor who gives up at the provider and goes back finds the page as they left it (the browser kept it): the buttons work again
  useEffect(() => {
    const back = (event: PageTransitionEvent) => event.persisted && setProvider(null)
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [])

  // The page is about to leave, or will be loaded again once the code is typed: the table is kept and the count goes out at once
  const leave = (method: AnyProvider | "email") => {
    keepDraft(table)
    trackClient("table_account_asked", { game: slug, action: actionOf(table), step: "signup", method: method === "email" ? method : (signInProviderOf(method) ?? undefined) }, { instant: true })
  }
  const email = useEmailWayIn({ next, flow: "signup", inWindow: true, disabled: provider !== null, onSent: () => leave("email") })

  async function start(provider: AnyProvider) {
    setProvider(provider)
    setError(null)
    leave(provider)
    const method = signInProviderOf(provider)
    if (method) trackClient("auth_started", { flow: "signup", method }, { instant: true })
    // On its way to the provider the page just goes: only a refusal comes back here
    const problem = await signInWith(provider, next)
    if (problem) {
      setProvider(null)
      setError(problem)
    }
  }

  const off = provider !== null || email.pending
  return (
    <DialogContent
      // The consent banner floats over the window: an answer to it is not a way out of this one, and must not be counted as one. Once a code is sent, a press beside the window does not lose the account: the cross closes it
      onInteractOutside={(event) => (email.after !== null || (event.target instanceof Element && event.target.closest("[data-slot=cookie-banner]"))) && event.preventDefault()}
      // On a touch screen the field would open the keyboard over the offer before it is read
      onOpenAutoFocus={(event) => {
        if (!window.matchMedia("(pointer: coarse)").matches) return
        event.preventDefault()
        if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
      }}
      // Black all over, whatever the page: `platform` with no tint takes the dark tokens again, without the hue that a game's page gives them
      className="platform relative max-h-[calc(100svh-2rem)] overflow-x-hidden overflow-y-auto bg-background [--tint:0]"
    >
      <CoverDrift covers={covers} rows={3} className="absolute inset-x-0 top-0 h-36 sm:h-44" />
      {/* The logo on its own black tile, as the app's icon has it: the letters would be lost over the covers */}
      <span className="relative mx-auto mt-4 flex size-20 items-center justify-center rounded-tile bg-background shadow-float sm:mt-10">
        <Logo className="h-14" />
      </span>
      {email.after !== null ? (
        <div>{email.after}</div>
      ) : (
        <>
          <DialogHeader className="relative text-center">
            <DialogTitle className="font-heading text-3xl text-balance">{joins ? t.accountJoinTitle : t.accountTitle}</DialogTitle>
            <DialogDescription className="text-balance whitespace-pre-line">{joins ? t.accountJoinDescription : t.accountDescription}</DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div>
            {email.form}
            <ProviderRow providers={providers} pending={provider} disabled={off} onSelect={start} />
          </div>
          <div className="flex flex-col items-center gap-3 text-center">
            <Button variant="ghost" size="lg" className="w-full" disabled={off} onClick={onGuest}>
              {t.accountGuest}
            </Button>
            <p className="text-xs text-balance text-muted-foreground">
              <AcceptTerms />
            </p>
          </div>
        </>
      )}
    </DialogContent>
  )
}
