"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { AFTER_SIGN_IN, safeNext, signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { secondStepNeeded, signInWith, signInWithPassword } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Input } from "@pbgo/ui/platform/input"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { cn } from "@pbgo/ui/utils"
import { AcceptTerms } from "@/components/accept-terms"
import { useEmailWayIn } from "@/components/email-way-in"
import { ProviderRow } from "@/components/provider-row"
import { useAuthTexts, useHrefIn } from "@/lib/i18n/site-locale"

/**
 * The sign-in, the card in the middle of the page of the sign-in and the sign-up (`AuthShell`: no navbar, the brand's lettering behind it): a centred title, a username and a password, then, under "or continue with", one button per provider that the project has switched on
 * (`providers`), side by side with nothing on them but the provider's small mark. A press on a provider leaves for it, and it sends the visitor back to `/auth/callback` and on to `next`; the
 * password signs in on the spot and a whole page load takes the visitor on to `next` (the cookies hold the session, so the proxy and the server see it), or, for a member whose account asks for a second step, to this page again, which asks for the code. Without a
 * member with no password, or who does not remember it, goes on with their address alone (`useEmailWayIn`: a code by e-mail, which makes the account of an address that has none). Without a
 * Supabase project (`enabled` is false) everything is off and says so, and `problem` is the page's way to tell a visitor that a sign-in just did not work (`signin`), which is
 * all it ever says: why belongs to the logs, not to a stranger. The one exception is `closed`: the visitor signed in with a provider to an account that they deleted (PLT-36), and they are told where the link that reopens it is.
 */
export function LoginCard({
  next,
  enabled,
  providers,
  problem,
  className,
}: {
  next: string
  enabled: boolean
  providers: AnyProvider[]
  problem: "signin" | "closed" | null
  className?: string
}) {
  const words = useAuthTexts()
  const t = words.signIn
  const hrefIn = useHrefIn()
  // What is on its way: the password, or a provider. While it is, nothing else can be pressed
  const [pending, setPending] = useState<AnyProvider | "password" | null>(null)
  const [error, setError] = useState<string | null>(
    problem === "closed" ? t.closed : problem === "signin" ? t.failed : null,
  )
  // The form of the address alone, in place of the username and the password
  const [byEmail, setByEmail] = useState(false)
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

  const card = cn("w-full max-w-md rounded-4xl border glass p-8 shadow-float sm:p-10", className)
  if (email.after !== null) return <section className={card}>{email.after}</section>
  return (
    <section aria-labelledby="login-title" className={card}>
      <div className="flex flex-col gap-2 text-center">
        <h1 id="login-title" className="font-heading text-3xl sm:text-4xl">
          {t.title}
        </h1>
        <p className="text-balance text-muted-foreground">{words.tagline}</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {byEmail ? (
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
            {t.submit}
          </Button>
        </form>
      )}
      <Button
        type="button"
        variant="ghost"
        size="lg"
        className="mt-3 w-full"
        disabled={off}
        onClick={() => {
          setError(null)
          setByEmail(!byEmail)
        }}
      >
        {byEmail ? words.byEmail.password : words.byEmail.submit}
      </Button>

      <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />
      {!enabled && <p className="mt-4 text-center text-sm text-muted-foreground">{t.unavailable}</p>}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t.newHere}{" "}
        <Link href={next === AFTER_SIGN_IN ? hrefIn("/signup") : `${hrefIn("/signup")}?next=${encodeURIComponent(next)}`} className="text-foreground underline underline-offset-4">
          {t.create}
        </Link>
      </p>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        <AcceptTerms flow="signIn" />
      </p>
    </section>
  )
}
