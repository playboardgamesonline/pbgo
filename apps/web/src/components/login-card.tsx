"use client"

import { useState, type FormEvent } from "react"
import { safeNext, signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { secondStepNeeded, signInWith, signInWithPassword } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Input } from "@pbgo/ui/platform/input"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { Perks } from "@pbgo/ui/platform/stats"
import { AcceptTerms } from "@/components/accept-terms"
import { AuthCard } from "@/components/auth-card"
import { useEmailWayIn } from "@/components/email-way-in"
import { ProviderRow } from "@/components/provider-row"
import { SignupPieces } from "@/components/signup-pieces"
import { useAuthTexts, useHrefIn } from "@/lib/i18n/site-locale"

/** What the page tells a visitor who comes back to it: a provider that did not work, an account that its member closed, a link of the e-mail that did not work. */
export type LoginProblem = "signin" | "closed" | "confirm"

/**
 * The login, the one way in for a member and a newcomer alike (the owner, 2026-12-26: no sign-in and sign-up side by side), a card in the middle of its page (`AuthShell`) under a picture of the pieces of a game on a table, with what is free under its title (`perks`): an e-mail address alone (`useEmailWayIn`: its code signs a member in and makes the account of a newcomer), then, under "or continue with", one button per
 * provider that the project has switched on (`providers`, side by side with nothing on them but the provider's small mark: a provider makes an account too) and, at the foot, the line about the Terms and the minimum age. It asks nobody whether they have an account. The username and the rest come after, on the first page of an account (`/me/welcome`).
 * A member who set a password opens its form with the quiet button under the providers, in place of the address. The password signs in on the spot and a whole page load takes the visitor on to `next` (the cookies hold the session, so the proxy and the server see it), or, for a member whose account asks for a second step, to this page again, which asks for the code.
 * Without a Supabase project (`enabled` is false) everything is off and says so. `problem` is what went wrong before the visitor came back here: a login that did not work says no more than that, since why belongs to the logs and not to a stranger; for a closed account (PLT-36) it says where the link that reopens it is.
 */
export function LoginCard({
  next,
  perks,
  enabled,
  providers,
  problem,
  className,
}: {
  next: string
  perks: readonly string[]
  enabled: boolean
  providers: AnyProvider[]
  problem: LoginProblem | null
  className?: string
}) {
  const words = useAuthTexts()
  const t = words.login
  const hrefIn = useHrefIn()
  // What is on its way: the password, or a provider. While it is, nothing else can be pressed
  const [pending, setPending] = useState<AnyProvider | "password" | null>(null)
  const [error, setError] = useState<string | null>(
    problem === "closed" ? t.closed : problem === "confirm" ? t.linkFailed : problem === "signin" ? t.failed : null,
  )
  // The username and the password, in place of the address alone
  const [byPassword, setByPassword] = useState(false)
  const email = useEmailWayIn({ next, flow: "signin", disabled: !enabled || pending !== null })
  const off = !enabled || pending !== null || email.pending

  async function start(provider: AnyProvider) {
    setPending(provider)
    setError(null)
    // The page is about to leave for the provider: the count goes out at once
    const method = signInProviderOf(provider)
    if (method) trackClient("auth_started", { flow: "signin", method }, { instant: true })
    const problem = await signInWith(provider, next)
    // On its way to the provider the page just goes: only a refusal comes back here
    if (problem) {
      setPending(null)
      setError(problem)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending("password")
    setError(null)
    trackClient("auth_started", { flow: "signin", method: "password" })
    const problem = await signInWithPassword(String(form.get("username") ?? ""), String(form.get("password") ?? ""))
    if (problem) {
      setPending(null)
      setError(problem)
      return
    }
    trackClient("signed_in", { method: "password", new_account: false }, { instant: true })
    // A member who set up the second step (PLT-129) has it left to pass: the sign-in page, drawn again, knows the session now and asks for the code, then takes them on to `next`
    const target = safeNext(next)
    window.location.assign((await secondStepNeeded()) ? `${hrefIn("/login")}?next=${encodeURIComponent(target)}` : target)
  }

  if (email.after !== null) return <AuthCard className={className}>{email.after}</AuthCard>
  return (
    <AuthCard aria-labelledby="login-title" className={className}>
      <div className="text-center">
        <SignupPieces />
        <h1 id="login-title" className="font-heading text-2xl text-balance sm:text-3xl">
          {t.title}
        </h1>
        <Perks items={perks} className="mt-4 gap-x-4" />
      </div>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!byPassword ? (
        <div className="mt-8">{email.form}</div>
      ) : (
        <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-username">{t.username}</Label>
            <Input id="login-username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required disabled={off} className="h-12" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-password">{t.password}</Label>
            <Input id="login-password" name="password" type="password" autoComplete="current-password" required disabled={off} className="h-12" />
          </div>
          <Button type="submit" size="xl" className="w-full" disabled={off}>
            {pending === "password" && <Spinner data-icon="inline-start" />}
            {t.name}
          </Button>
        </form>
      )}

      <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />
      {!enabled && <p className="mt-4 text-center text-sm text-muted-foreground">{t.unavailable}</p>}

      <Button
        type="button"
        variant="ghost"
        className="mx-auto mt-6 flex text-muted-foreground"
        disabled={off}
        onClick={() => {
          setError(null)
          setByPassword(!byPassword)
        }}
      >
        {byPassword ? words.byEmail.submit : words.byEmail.password}
      </Button>

      <p className="mt-6 text-center text-xs text-balance text-muted-foreground">
        <AcceptTerms />
      </p>
    </AuthCard>
  )
}
