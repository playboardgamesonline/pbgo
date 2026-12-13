"use client"

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { AFTER_SIGN_IN, DISPLAY_NAME_MAX, PASSWORD_MIN, RESEND_SECONDS, checkSignup, signInProviderOf, type AnyProvider, type SignupFields, type SignupProblems } from "@pbgo/accounts"
import { signInWith, signUpWithPassword } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { NEWSLETTER_CONSENT } from "@pbgo/core/lib/newsletter"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Checkbox } from "@pbgo/ui/platform/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Label } from "@pbgo/ui/platform/label"
import { PasswordInput } from "@pbgo/ui/platform/password-input"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { cn } from "@pbgo/ui/utils"
import { ProviderRow } from "@/components/provider-row"
import { SignupCode } from "@/components/signup-code"
import { useCountdown } from "@/lib/use-countdown"

/** The order of the fields on the screen: where the focus goes first when more than one is wrong. */
const FIELDS = ["email", "password", "name"] as const

/**
 * The sign-up, the card in the middle of the same page as the sign-in's (`AuthShell`), dressed like it: an e-mail address, a password and a display name that may be left empty, a line about the Terms and the minimum age, then, under "or continue with", the
 * providers that the project has switched on (`providers`: a provider's sign-in makes an account too). It has two steps. The form checks what it can before anything leaves (`checkSignup`), then asks Supabase Auth to create the account; nobody is signed in yet, an e-mail with a code and a link
 * goes to the address, and the card turns to the code (`SignupCode`), which confirms the address and signs the visitor in on `next`. An address that already has an account goes through the same steps, and nothing is sent: the page never says which
 * addresses are taken. Without a Supabase project (`enabled` is false) everything is off and says so, and `linkFailed` is the page's way to tell a visitor that the link of the e-mail did not work (`/auth/confirm`).
 */
export function SignupCard({ next, enabled, providers, linkFailed, className }: { next: string; enabled: boolean; providers: AnyProvider[]; linkFailed: boolean; className?: string }) {
  const [step, setStep] = useState<"form" | "code">("form")
  const [fields, setFields] = useState<SignupFields>({ email: "", password: "", name: "" })
  const [problems, setProblems] = useState<SignupProblems>({})
  // What is on its way: the form, or a provider. While it is, nothing else can be pressed
  const [pending, setPending] = useState<AnyProvider | "signup" | null>(null)
  const loginHref = next === AFTER_SIGN_IN ? "/login" : `/login?next=${encodeURIComponent(next)}`
  const [error, setError] = useState<ReactNode>(
    linkFailed ? (
      <>
        That link has expired or was already used. If your address is confirmed, <Link href={loginHref}>sign in</Link>. If not, create the account again to get a new code.
      </>
    ) : null,
  )
  // The box of the newsletter: unticked, and nothing happens with it until the address is confirmed (the code, or the link of the e-mail)
  const [newsletter, setNewsletter] = useState(false)
  const [sentTo, setSentTo] = useState("")
  const [waiting, startWaiting] = useCountdown()
  const form = useRef<HTMLFormElement>(null)
  // The field to put the focus in once the form is back: it is disabled while a request is on its way
  const focusAfter = useRef<keyof SignupFields | null>(null)
  const off = !enabled || pending !== null

  useEffect(() => {
    if (pending !== null || focusAfter.current === null) return
    const field = form.current?.elements.namedItem(focusAfter.current)
    focusAfter.current = null
    if (field instanceof HTMLElement) field.focus()
  })

  function edit(key: keyof SignupFields) {
    return (event: { target: { value: string } }) => {
      setFields((current) => ({ ...current, [key]: event.target.value }))
      setProblems((current) => {
        const rest = { ...current }
        delete rest[key]
        return rest
      })
    }
  }

  async function start(provider: AnyProvider) {
    setPending(provider)
    setError(null)
    // The page is about to leave for the provider: the count goes out at once
    const method = signInProviderOf(provider)
    if (method) trackClient("auth_started", { flow: "signup", method }, { instant: true })
    const problem = await signInWith(provider, next)
    // On its way to the provider the page just goes: only a refusal comes back here
    if (problem) {
      setPending(null)
      setError(problem)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const checked = checkSignup(fields)
    if (!checked.ok) {
      setProblems(checked.problems)
      focusAfter.current = FIELDS.find((key) => checked.problems[key]) ?? null
      return
    }
    setProblems({})
    setPending("signup")
    trackClient("auth_started", { flow: "signup", method: "password" })
    const outcome = await signUpWithPassword({ ...checked.entry, next, newsletter })
    setPending(null)
    if (!outcome.sent) {
      if (outcome.field) {
        setProblems({ [outcome.field]: outcome.message })
        focusAfter.current = outcome.field
      } else {
        setError(outcome.message)
      }
      return
    }
    trackClient("signup_code_sent", { resent: false })
    startWaiting(RESEND_SECONDS)
    setSentTo(checked.entry.email)
    setStep("code")
  }

  return (
    <section aria-labelledby="signup-title" className={cn("w-full max-w-md rounded-4xl border glass p-8 shadow-float sm:p-10", className)}>
      {step === "code" ? (
        <SignupCode email={sentTo} next={next} newsletter={newsletter} waiting={waiting} onSent={() => startWaiting(RESEND_SECONDS)} onBack={() => setStep("form")} />
      ) : (
        <>
          <div className="flex flex-col gap-2 text-center">
            <h1 id="signup-title" className="font-heading text-3xl sm:text-4xl">
              Create an account
            </h1>
            <p className="text-balance text-muted-foreground">Keep your games, your friends and your stats on every device.</p>
          </div>

          {error && (
            <Alert variant="destructive" className="mt-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form ref={form} onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
            <Field data-invalid={problems.email ? true : undefined}>
              <FieldLabel htmlFor="signup-email">E-mail</FieldLabel>
              <Input
                id="signup-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={fields.email}
                onChange={edit("email")}
                disabled={off}
                className="h-12"
                aria-invalid={problems.email ? true : undefined}
                aria-describedby={problems.email ? "signup-email-error" : undefined}
              />
              <FieldError id="signup-email-error">{problems.email}</FieldError>
            </Field>
            <Field data-invalid={problems.password ? true : undefined}>
              <FieldLabel htmlFor="signup-password">Password</FieldLabel>
              <PasswordInput
                id="signup-password"
                name="password"
                autoComplete="new-password"
                required
                value={fields.password}
                onChange={edit("password")}
                disabled={off}
                className="h-12"
                aria-invalid={problems.password ? true : undefined}
                aria-describedby={problems.password ? "signup-password-error signup-password-help" : "signup-password-help"}
              />
              <FieldDescription id="signup-password-help">At least {PASSWORD_MIN} characters.</FieldDescription>
              <FieldError id="signup-password-error">{problems.password}</FieldError>
            </Field>
            <Field data-invalid={problems.name ? true : undefined}>
              <FieldLabel htmlFor="signup-name">
                Display name <span className="text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input
                id="signup-name"
                name="name"
                autoComplete="nickname"
                autoCapitalize="words"
                value={fields.name}
                onChange={edit("name")}
                disabled={off}
                className="h-12"
                aria-invalid={problems.name ? true : undefined}
                aria-describedby={problems.name ? "signup-name-error signup-name-help" : "signup-name-help"}
              />
              <FieldDescription id="signup-name-help">
                The name the other players see, {DISPLAY_NAME_MAX} characters at most. Without one, it is the start of your e-mail address.
              </FieldDescription>
              <FieldError id="signup-name-error">{problems.name}</FieldError>
            </Field>
            <div className="flex items-start gap-3">
              <Checkbox id="signup-newsletter" name="newsletter" checked={newsletter} onCheckedChange={(value) => setNewsletter(value === true)} disabled={off} className="mt-0.5" />
              <Label htmlFor="signup-newsletter" className="text-sm font-normal leading-snug text-muted-foreground">
                {NEWSLETTER_CONSENT}
              </Label>
            </div>
            <Button type="submit" size="xl" className="w-full" disabled={off}>
              {pending === "signup" && <Spinner data-icon="inline-start" />}
              Create account
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              By creating an account you accept the{" "}
              <Link href="/legal/terms" className="underline underline-offset-4">
                Terms of Use
              </Link>{" "}
              and the{" "}
              <Link href="/legal/privacy" className="underline underline-offset-4">
                Privacy Policy
              </Link>
              . You must be 13 or older.
            </p>
          </form>

          <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />
          {!enabled && <p className="mt-4 text-center text-sm text-muted-foreground">Creating an account is not available on this site yet.</p>}

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href={loginHref} className="text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </>
      )}
    </section>
  )
}
