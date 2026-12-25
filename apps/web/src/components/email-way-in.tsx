"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { DISPLAY_NAME_MAX, RESEND_SECONDS, checkNickname, safeNext } from "@pbgo/accounts"
import { saveNickname, secondStepNeeded, sendEmailCode } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { gameRequest } from "@pbgo/core/lib/api"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { DialogDescription, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Field, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { EDIT_PROFILE_TEXTS, profileProblem } from "@/lib/i18n/edit-profile"
import { useAuthTexts, useGamePageTexts, useHrefIn, useSiteLocale } from "@/lib/i18n/site-locale"
import { messageOf } from "@/lib/table-door"
import { useCountdown } from "@/lib/use-countdown"
import { SignupCode } from "./signup-code"

/**
 * The way in with an e-mail address alone, for a member and a newcomer alike (the window that offers an account to a guest who opens a table, and the sign-in page): the address, then the code it receives, then, for an account that is new, a
 * username. Nothing on the screen says whether the address had an account: only who reads its mailbox finds out. `form` is the field and its button, for the address, and `after` the step that takes its place, null until a code is sent.
 * It ends with a whole page load of `next` (the cookies hold the session), or of the sign-in page for a member whose account asks for a second step (PLT-129), which takes them on to `next`.
 */
export function useEmailWayIn({
  next,
  flow,
  inWindow = false,
  disabled = false,
  onSent,
  onSignedIn,
}: {
  next: string
  /** What the start counts as (`auth_started`). */
  flow: "signin" | "signup"
  inWindow?: boolean
  disabled?: boolean
  /** A code was sent for the first time. */
  onSent?: () => void
  /** The code worked: from here the visitor is signed in, whatever they do next. */
  onSignedIn?: () => void
}): { form: ReactNode; after: ReactNode | null; pending: boolean } {
  const words = useAuthTexts()
  const locale = useSiteLocale()
  const hrefIn = useHrefIn()
  const [step, setStep] = useState<"email" | "code" | "name">("email")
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

  async function goOn() {
    const target = safeNext(next)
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
        <FieldLabel htmlFor="way-in-email">{words.signUp.email}</FieldLabel>
        <Input
          id="way-in-email"
          name="email"
          type="email"
          autoComplete="email"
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

  const signedIn = async (newAccount: boolean) => {
    onSignedIn?.()
    if (newAccount) setStep("name")
    else await goOn()
  }
  const after =
    step === "code" && sentTo !== null ? (
      <SignupCode email={sentTo} next={next} waiting={waiting} inWindow={inWindow} onSignedIn={signedIn} onSent={() => startWaiting(RESEND_SECONDS)} onBack={() => setStep("email")} />
    ) : step === "name" ? (
      <UsernameStep inWindow={inWindow} onDone={goOn} />
    ) : null
  return { form, after, pending }
}

/** The username of an account that was just made with an address alone. Without this step the other players would see the start of that address. */
function UsernameStep({ inWindow, onDone }: { inWindow: boolean; onDone: () => Promise<void> }) {
  const t = useGamePageTexts()
  const texts = EDIT_PROFILE_TEXTS[useSiteLocale()]
  const [name, setName] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const Title = inWindow ? DialogTitle : "h1"
  const Help = inWindow ? DialogDescription : "p"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const checked = checkNickname(name)
    if (!checked.ok) return setError(profileProblem(checked.problem, texts))
    setError(null)
    setPending(true)
    try {
      await gameRequest("/api/hub/profile", { method: "POST", body: JSON.stringify({ nickname: checked.nickname }) })
    } catch (failure) {
      setPending(false)
      setError(messageOf(failure))
      return
    }
    // The account's own copy, for the navbar: the profile has the username already, so one that cannot be written holds nobody back
    await saveNickname(checked.nickname)
    await onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <Title id={inWindow ? undefined : "way-in-title"} className="font-heading text-3xl">
          {t.sitTitle}
        </Title>
        <Help className="text-balance text-muted-foreground">{t.sitDescription}</Help>
      </div>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="way-in-name">{t.username}</FieldLabel>
        <Input
          id="way-in-name"
          name="nickname"
          autoComplete="nickname"
          autoFocus
          maxLength={DISPLAY_NAME_MAX}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
          disabled={pending}
          className="h-12"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "way-in-name-error" : undefined}
        />
        <FieldError id="way-in-name-error">{error}</FieldError>
      </Field>
      <Button type="submit" size="xl" className="w-full" disabled={pending || name.trim() === ""}>
        {pending && <Spinner data-icon="inline-start" />}
        {t.continue}
      </Button>
    </form>
  )
}
