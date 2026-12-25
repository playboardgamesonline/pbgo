"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { signInWith } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { goOnAsGuest, keepDraft, wentOnAsGuest, type TableDraft } from "@/lib/table-ask"
import { useAuthTexts, useGamePageTexts, useHrefIn } from "@/lib/i18n/site-locale"
import { AcceptTerms } from "./accept-terms"
import { ProviderRow } from "./provider-row"

// The window that a guest who opens a table gets first (2026-12-25, the owner's ask): it offers an account and says what it is for, and that the people they invite need none. It is an offer: "Continue as a guest" opens the table as before, and the visitor is not
// asked again in this tab. Joining a table and the Play search never ask. Every way out is counted (`table_account_asked`), to decide later whether a table should need an account. The table they were setting is kept while they are away (`keepDraft`), and `TableCreator` opens it when they are back.

/** `ask(draft)` answers whether the table may be opened now: at once for a visitor who is not asked, else once they go on as a guest; false when they close the window (or leave for the sign-in, which never answers). `providers` null: there are no accounts here, nobody is asked. */
export function useAccountAsk(slug: string, signedIn: boolean, providers: readonly AnyProvider[] | null) {
  const [asked, setAsked] = useState<{ draft: TableDraft; answer: (open: boolean) => void } | null>(null)

  const ask = useCallback(
    (draft: TableDraft): Promise<boolean> => {
      if (signedIn || providers === null || wentOnAsGuest()) return Promise.resolve(true)
      trackClient("table_account_asked", { game: slug, step: "shown" })
      return new Promise((answer) => setAsked({ draft, answer }))
    },
    [slug, signedIn, providers],
  )

  const close = (step: "guest" | "closed") => {
    trackClient("table_account_asked", { game: slug, step })
    if (step === "guest") goOnAsGuest()
    asked?.answer(step === "guest")
    setAsked(null)
  }

  const dialog = (
    <Dialog open={asked !== null} onOpenChange={(open) => !open && close("closed")}>
      {asked && <AccountOffer slug={slug} draft={asked.draft} providers={providers ?? []} onGuest={() => close("guest")} />}
    </Dialog>
  )
  return { ask, dialog }
}

function AccountOffer({ slug, draft, providers, onGuest }: { slug: string; draft: TableDraft; providers: readonly AnyProvider[]; onGuest: () => void }) {
  const t = useGamePageTexts()
  const words = useAuthTexts()
  const hrefIn = useHrefIn()
  const router = useRouter()
  const [pending, setPending] = useState<AnyProvider | null>(null)
  const [error, setError] = useState<string | null>(null)

  // A visitor who gives up at the provider and goes back finds the page as they left it (the browser kept it): the buttons work again
  useEffect(() => {
    const back = (event: PageTransitionEvent) => event.persisted && setPending(null)
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [])

  // The page is about to leave: the table is kept and the count goes out at once
  const leave = (step: "signup" | "signin", method: AnyProvider | "email") => {
    keepDraft(draft)
    trackClient("table_account_asked", { game: slug, step, method: method === "email" ? method : (signInProviderOf(method) ?? undefined) }, { instant: true })
  }
  const goTo = (step: "signup" | "signin") => {
    leave(step, "email")
    router.push(`${hrefIn(step === "signup" ? "/signup" : "/login")}?next=${encodeURIComponent(window.location.pathname)}`)
  }
  async function start(provider: AnyProvider) {
    setPending(provider)
    setError(null)
    leave("signup", provider)
    const method = signInProviderOf(provider)
    if (method) trackClient("auth_started", { flow: "signup", method }, { instant: true })
    // On its way to the provider the page just goes: only a refusal comes back here
    const problem = await signInWith(provider, window.location.pathname)
    if (problem) {
      setPending(null)
      setError(problem)
    }
  }

  const off = pending !== null
  return (
    <DialogContent
      // The consent banner floats over the window: an answer to it is not a way out of this one, and must not be counted as one
      onInteractOutside={(event) => event.target instanceof Element && event.target.closest("[data-slot=cookie-banner]") && event.preventDefault()}
      className="max-h-[calc(100svh-2rem)] overflow-y-auto"
    >
      <DialogHeader className="pe-10">
        <DialogTitle>{t.accountTitle}</DialogTitle>
        <DialogDescription>{t.accountDescription}</DialogDescription>
      </DialogHeader>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div>
        <Button size="xl" className="w-full" disabled={off} onClick={() => goTo("signup")}>
          {words.signUp.submit}
        </Button>
        <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        <Button variant="ghost" size="lg" className="w-full" disabled={off} onClick={onGuest}>
          {t.accountGuest}
        </Button>
        <p className="text-muted-foreground">
          {words.signUp.already}{" "}
          <button type="button" disabled={off} onClick={() => goTo("signin")} className="cursor-pointer text-foreground underline underline-offset-4">
            {words.signUp.signIn}
          </button>
        </p>
        <p className="text-xs text-muted-foreground">
          <AcceptTerms flow="signUp">{` ${words.signUp.age}`}</AcceptTerms>
        </p>
      </div>
    </DialogContent>
  )
}
