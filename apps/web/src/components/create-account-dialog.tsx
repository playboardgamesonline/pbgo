"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { signInWith } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { CoverDrift } from "@pbgo/ui/platform/cover-drift"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Logo } from "@pbgo/ui/platform/logo"
import { goOnAsGuest, keepDraft, takeDraft, wentOnAsGuest, type TableDraft } from "@/lib/table-ask"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useSearchIndex } from "@/lib/search-index"
import { AcceptTerms } from "./accept-terms"
import { useEmailWayIn } from "./email-way-in"
import { ProviderRow } from "./provider-row"

// The window that a guest who opens a table gets first (2026-12-25, the owner's ask): it offers an account, with an e-mail address (`useEmailWayIn`: a code signs in a member and makes the account of a newcomer, so nobody is asked which they are) or a provider, and says what it is for, and that the people they invite need none. It is an offer: "Continue as a guest" opens the table as before, and the visitor is not
// asked again in this tab. Joining a table and the Play search never ask. Every way out is counted (`table_account_asked`), to decide later whether a table should need an account. The table they were setting is kept while they are away (`keepDraft`), and `TableCreator` opens it when they are back.

/** `ask(draft)` answers whether the table may be opened now: at once for a visitor who is not asked, else once they go on as a guest; false when they close the window (or leave for a provider, which never answers). `providers` null: there are no accounts here, nobody is asked. */
export function useAccountAsk(slug: string, signedIn: boolean, providers: readonly AnyProvider[] | null) {
  const [asked, setAsked] = useState<{ draft: TableDraft; answer: (open: boolean) => void } | null>(null)
  // The code of the e-mail worked: closing the window at the username only goes on, with the account
  const signedInHere = useRef(false)

  const ask = useCallback(
    (draft: TableDraft): Promise<boolean> => {
      if (signedIn || providers === null || wentOnAsGuest()) return Promise.resolve(true)
      trackClient("table_account_asked", { game: slug, step: "shown" })
      return new Promise((answer) => setAsked({ draft, answer }))
    },
    [slug, signedIn, providers],
  )

  const close = (step: "guest" | "closed") => {
    if (signedInHere.current) return window.location.reload()
    trackClient("table_account_asked", { game: slug, step })
    if (step === "guest") goOnAsGuest()
    // A table kept for a sign-up that is given up (the window closed at the code) must not open by itself later
    else takeDraft(slug)
    asked?.answer(step === "guest")
    setAsked(null)
  }

  const dialog = (
    <Dialog open={asked !== null} onOpenChange={(open) => !open && close("closed")}>
      {asked && <AccountOffer slug={slug} draft={asked.draft} providers={providers ?? []} onGuest={() => close("guest")} onSignedIn={() => (signedInHere.current = true)} />}
    </Dialog>
  )
  return { ask, dialog }
}

function AccountOffer({ slug, draft, providers, onGuest, onSignedIn }: { slug: string; draft: TableDraft; providers: readonly AnyProvider[]; onGuest: () => void; onSignedIn: () => void }) {
  const t = useGamePageTexts()
  const locale = useSiteLocale()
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
    keepDraft(draft)
    trackClient("table_account_asked", { game: slug, step: "signup", method: method === "email" ? method : (signInProviderOf(method) ?? undefined) }, { instant: true })
  }
  const email = useEmailWayIn({ next: window.location.pathname, flow: "signup", inWindow: true, disabled: provider !== null, onSent: () => leave("email"), onSignedIn })

  async function start(provider: AnyProvider) {
    setProvider(provider)
    setError(null)
    leave(provider)
    const method = signInProviderOf(provider)
    if (method) trackClient("auth_started", { flow: "signup", method }, { instant: true })
    // On its way to the provider the page just goes: only a refusal comes back here
    const problem = await signInWith(provider, window.location.pathname)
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
            <DialogTitle className="font-heading text-3xl text-balance">{t.accountTitle}</DialogTitle>
            <DialogDescription className="text-balance whitespace-pre-line">{t.accountDescription}</DialogDescription>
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
              <AcceptTerms flow="signIn" />
            </p>
          </div>
        </>
      )}
    </DialogContent>
  )
}
