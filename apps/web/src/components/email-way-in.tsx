"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { RESEND_SECONDS, safeNext, welcomePath } from "@pbgo/accounts"
import { secondStepNeeded, sendEmailCode } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Field, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { useAuthTexts, useHrefIn, useSiteLocale } from "@/lib/i18n/site-locale"
import { useCountdown } from "@/lib/use-countdown"
import { SignupCode } from "./signup-code"

/**
 * The way in with an e-mail address alone, for a member and a newcomer alike (the sign-up, the sign-in and the window that offers an account to a guest who opens a table): the address, then the code it receives. Nothing on the screen says whether the address had an account: only who reads its mailbox finds out. `form` is the field and its button, for the address, and `after` the step that takes its place, null until a code is sent.
 * It ends with a whole page load of `next` (the cookies hold the session), of the page of its first steps for an account that is new (`welcomePath`), or of the sign-in page for a member whose account asks for a second step (PLT-129), which takes them on to `next`.
 */
export function useEmailWayIn({
  next,
  flow,
  inWindow = false,
  disabled = false,
  onSent,
}: {
  next: string
  /** What the start counts as (`auth_started`). */
  flow: "signin" | "signup"
  inWindow?: boolean
  disabled?: boolean
  /** A code was sent for the first time. */
  onSent?: () => void
}): { form: ReactNode; after: ReactNode | null; pending: boolean } {
  const words = useAuthTexts()
  const locale = useSiteLocale()
  const hrefIn = useHrefIn()
  const [step, setStep] = useState<"email" | "code">("email")
  const [email, setEmail] = useState("")
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [waiting, startWaiting] = useCountdown()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The browser itself refuses an empty field and an address that is not one, in the visitor's language: what comes here passed that
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim()
    // The code that this address was sent a moment ago still works, and another one would be refused
    if (address === sentTo && waiting > 0) return setStep("code")
    setPending(true)
    setError(null)
    trackClient("auth_started", { flow, method: "email_code" })
    const outcome = await sendEmailCode(address, next, locale)
    setPending(false)
    if (outcome.status !== "sent") return setError(outcome.message)
    trackClient("signup_code_sent", { resent: false })
    if (sentTo === null) onSent?.()
    startWaiting(RESEND_SECONDS)
    setSentTo(address)
    setStep("code")
  }

  async function goOn(newAccount: boolean) {
    const target = newAccount ? welcomePath(next) : safeNext(next)
    window.location.assign((await secondStepNeeded()) ? `${hrefIn("/login")}?next=${encodeURIComponent(target)}` : target)
  }

  const form = (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Field>
        {/* The one field of the form names itself, so the label is for a screen reader */}
        <FieldLabel htmlFor="way-in-email" className="sr-only">{words.signUp.email}</FieldLabel>
        <Input
          id="way-in-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={words.signUp.email}
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={disabled || pending}
          className="h-12"
        />
      </Field>
      <Button type="submit" size="xl" className="w-full" disabled={disabled || pending}>
        {pending && <Spinner data-icon="inline-start" />}
        {words.byEmail.submit}
      </Button>
    </form>
  )

  const after =
    step === "code" && sentTo !== null ? (
      <SignupCode email={sentTo} next={next} waiting={waiting} inWindow={inWindow} onSignedIn={goOn} onSent={() => startWaiting(RESEND_SECONDS)} onBack={() => setStep("email")} />
    ) : null
  return { form, after, pending }
}
