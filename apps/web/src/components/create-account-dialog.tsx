"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { DISPLAY_NAME_MAX, PASSWORD_MIN, RESEND_SECONDS, checkSignup, signInProviderOf, type AnyProvider, type SignupFields, type SignupProblems } from "@pbgo/accounts"
import { signInWith, signUpWithPassword } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { CoverDrift } from "@pbgo/ui/platform/cover-drift"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Logo } from "@pbgo/ui/platform/logo"
import { PasswordInput } from "@pbgo/ui/platform/password-input"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { goOnAsGuest, keepDraft, takeDraft, wentOnAsGuest, type TableDraft } from "@/lib/table-ask"
import { useAuthTexts, useGamePageTexts, useHrefIn, useSiteLocale } from "@/lib/i18n/site-locale"
import { useSearchIndex } from "@/lib/search-index"
import { useCountdown } from "@/lib/use-countdown"
import { AcceptTerms } from "./accept-terms"
import { ProviderRow } from "./provider-row"
import { SignupCode } from "./signup-code"

// The window that a guest who opens a table gets first (2026-12-25, the owner's ask): it offers an account, made right there with an e-mail address or a provider, and says what it is for, and that the people they invite need none. It is an offer: "Continue as a guest" opens the table as before, and the visitor is not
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
    // A table kept for a sign-up that is given up (the window closed at the code) must not open by itself later
    else takeDraft(slug)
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

/** The one window has the whole sign-up: the e-mail address, then the password and the name under it, then the code of the e-mail (`SignupCode`), which signs the visitor in on the page they are on. */
type Step = "email" | "password" | "code"

function AccountOffer({ slug, draft, providers, onGuest }: { slug: string; draft: TableDraft; providers: readonly AnyProvider[]; onGuest: () => void }) {
  const t = useGamePageTexts()
  const words = useAuthTexts()
  const locale = useSiteLocale()
  const hrefIn = useHrefIn()
  const router = useRouter()
  const [step, setStep] = useState<Step>("email")
  // The covers of the games that can be played now, behind the head of the window: what the search has already asked for, or asks for once it is open
  const games = useSearchIndex(locale)
  const covers = useMemo(() => (games ?? []).flatMap((game) => (game.live && game.pictureFills && game.picture ? [game.picture] : [])), [games])
  const [fields, setFields] = useState<SignupFields>({ email: "", password: "", name: "" })
  const [problems, setProblems] = useState<SignupProblems>({})
  const [sentTo, setSentTo] = useState("")
  const [waiting, startWaiting] = useCountdown()
  const [pending, setPending] = useState<AnyProvider | "signup" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)

  // A visitor who gives up at the provider and goes back finds the page as they left it (the browser kept it): the buttons work again
  useEffect(() => {
    const back = (event: PageTransitionEvent) => event.persisted && setPending(null)
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [])

  // The address is given: the cursor goes to the field that came under it
  useEffect(() => {
    const field = step === "password" ? form.current?.elements.namedItem("password") : null
    if (field instanceof HTMLElement) field.focus()
  }, [step])

  // The page is about to leave, or will be loaded again once the code is typed: the table is kept and the count goes out at once
  const leave = (way: "signup" | "signin", method: AnyProvider | "email") => {
    keepDraft(draft)
    trackClient("table_account_asked", { game: slug, step: way, method: method === "email" ? method : (signInProviderOf(method) ?? undefined) }, { instant: true })
  }
  const signIn = () => {
    leave("signin", "email")
    router.push(`${hrefIn("/login")}?next=${encodeURIComponent(window.location.pathname)}`)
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

  // The browser itself refuses an empty field, an address that is not one and a short password, in the visitor's language: what comes here passed that
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === "email") return setStep("password")
    setError(null)
    const checked = checkSignup(fields)
    setProblems(checked.ok ? {} : checked.problems)
    if (!checked.ok) return
    setPending("signup")
    trackClient("auth_started", { flow: "signup", method: "password" })
    const outcome = await signUpWithPassword({ ...checked.entry, next: window.location.pathname, newsletter: false, language: locale })
    setPending(null)
    if (!outcome.sent) {
      if (outcome.field) setProblems({ [outcome.field]: outcome.message })
      else setError(outcome.message)
      return
    }
    leave("signup", "email")
    trackClient("signup_code_sent", { resent: false })
    startWaiting(RESEND_SECONDS)
    setSentTo(checked.entry.email)
    setStep("code")
  }

  const edit = (key: keyof SignupFields) => (event: ChangeEvent<HTMLInputElement>) => {
    setFields((current) => ({ ...current, [key]: event.target.value }))
    setProblems((current) => ({ ...current, [key]: undefined }))
  }

  const off = pending !== null
  return (
    <DialogContent
      // The consent banner floats over the window: an answer to it is not a way out of this one, and must not be counted as one. While a code is awaited, a press beside the window does not lose the sign-up: the cross closes it
      onInteractOutside={(event) => (step === "code" || (event.target instanceof Element && event.target.closest("[data-slot=cookie-banner]"))) && event.preventDefault()}
      // On a touch screen the field would open the keyboard over the offer before it is read
      onOpenAutoFocus={(event) => {
        if (!window.matchMedia("(pointer: coarse)").matches) return
        event.preventDefault()
        if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
      }}
      className="relative max-h-[calc(100svh-2rem)] overflow-x-hidden overflow-y-auto"
    >
      <CoverDrift covers={covers} rows={3} className="absolute inset-x-0 top-0 h-36 sm:h-44" />
      {/* The logo on its own black tile, as the app's icon has it: the letters would be lost over the covers */}
      <span className="relative mx-auto mt-4 flex size-20 items-center justify-center rounded-tile bg-background shadow-float sm:mt-10">
        <Logo className="h-14" />
      </span>
      {step === "code" ? (
        <div>
          <SignupCode email={sentTo} next={window.location.pathname} waiting={waiting} inWindow onSent={() => startWaiting(RESEND_SECONDS)} onBack={() => setStep("password")} />
        </div>
      ) : (
        <>
          <DialogHeader className="relative text-center">
            <DialogTitle className="font-heading text-3xl text-balance">{t.accountTitle}</DialogTitle>
            {/* Read by then, and its room is for the fields */}
            <DialogDescription className={step === "password" ? "sr-only" : "text-balance"}>{t.accountDescription}</DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div>
            <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
              <Field data-invalid={problems.email ? true : undefined}>
                <FieldLabel htmlFor="ask-email">{words.signUp.email}</FieldLabel>
                <Input
                  id="ask-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={fields.email}
                  onChange={edit("email")}
                  disabled={off}
                  className="h-12"
                  aria-invalid={problems.email ? true : undefined}
                  aria-describedby={problems.email ? "ask-email-error" : undefined}
                />
                <FieldError id="ask-email-error">{problems.email}</FieldError>
              </Field>
              {step === "password" && (
                <>
                  <Field data-invalid={problems.password ? true : undefined}>
                    <FieldLabel htmlFor="ask-password">{words.signUp.password}</FieldLabel>
                    <PasswordInput
                      id="ask-password"
                      name="password"
                      autoComplete="new-password"
                      required
                      minLength={PASSWORD_MIN}
                      value={fields.password}
                      onChange={edit("password")}
                      disabled={off}
                      className="h-12"
                      aria-invalid={problems.password ? true : undefined}
                      aria-describedby={problems.password ? "ask-password-error ask-password-help" : "ask-password-help"}
                    />
                    <FieldDescription id="ask-password-help">{words.signUp.passwordHelp(PASSWORD_MIN)}</FieldDescription>
                    <FieldError id="ask-password-error">{problems.password}</FieldError>
                  </Field>
                  <Field data-invalid={problems.name ? true : undefined}>
                    <FieldLabel htmlFor="ask-name">
                      {words.signUp.name} <span className="text-muted-foreground">{words.signUp.optional}</span>
                    </FieldLabel>
                    <Input
                      id="ask-name"
                      name="name"
                      autoComplete="nickname"
                      autoCapitalize="words"
                      value={fields.name}
                      onChange={edit("name")}
                      disabled={off}
                      className="h-12"
                      aria-invalid={problems.name ? true : undefined}
                      aria-describedby={problems.name ? "ask-name-error ask-name-help" : "ask-name-help"}
                    />
                    <FieldDescription id="ask-name-help">{words.signUp.nameHelp(DISPLAY_NAME_MAX)}</FieldDescription>
                    <FieldError id="ask-name-error">{problems.name}</FieldError>
                  </Field>
                </>
              )}
              <Button type="submit" size="xl" className="w-full" disabled={off}>
                {pending === "signup" && <Spinner data-icon="inline-start" />}
                {words.signUp.submit}
              </Button>
            </form>
            {step === "email" && <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />}
          </div>
          <div className="flex flex-col items-center gap-3 text-center">
            <Button variant="ghost" size="lg" className="w-full" disabled={off} onClick={onGuest}>
              {t.accountGuest}
            </Button>
            <p className="text-muted-foreground">
              {words.signUp.already}{" "}
              <button type="button" disabled={off} onClick={signIn} className="cursor-pointer text-foreground underline underline-offset-4">
                {words.signUp.signIn}
              </button>
            </p>
            <p className="text-xs text-muted-foreground">
              <AcceptTerms flow="signUp" />
            </p>
          </div>
        </>
      )}
    </DialogContent>
  )
}
