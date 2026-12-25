"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { AFTER_SIGN_IN, signInProviderOf, type AnyProvider } from "@pbgo/accounts"
import { signInWith } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { cn } from "@pbgo/ui/utils"
import { AcceptTerms } from "@/components/accept-terms"
import { useEmailWayIn } from "@/components/email-way-in"
import { ProviderRow } from "@/components/provider-row"
import { useAuthTexts, useHrefIn } from "@/lib/i18n/site-locale"

/**
 * The sign-up, the card in the middle of the same page as the sign-in's (`AuthShell`), dressed like it: an e-mail address alone (`useEmailWayIn`: its code makes the account, or signs in a member who came here), a line about the Terms and the minimum age, then, under "or continue with", the
 * providers that the project has switched on (`providers`: a provider's sign-in makes an account too). The username and the rest come after, on the first page of the account (`/me/welcome`). Without a Supabase project (`enabled` is false) everything is off and says so, and `linkFailed` is
 * the page's way to tell a visitor that the link of the e-mail did not work (`/auth/confirm`).
 */
export function SignupCard({ next, enabled, providers, linkFailed, className }: { next: string; enabled: boolean; providers: AnyProvider[]; linkFailed: boolean; className?: string }) {
  const words = useAuthTexts()
  const t = words.signUp
  const hrefIn = useHrefIn()
  const [pending, setPending] = useState<AnyProvider | null>(null)
  const loginHref = next === AFTER_SIGN_IN ? hrefIn("/login") : `${hrefIn("/login")}?next=${encodeURIComponent(next)}`
  const [error, setError] = useState<ReactNode>(
    linkFailed ? (
      <>
        {t.linkFailed[0]}
        <Link href={loginHref}>{t.linkFailed[1]}</Link>
        {t.linkFailed[2]} {t.linkFailedRest}
      </>
    ) : null,
  )
  const email = useEmailWayIn({ next, flow: "signup", disabled: !enabled || pending !== null })
  const off = !enabled || pending !== null || email.pending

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

  const card = cn("w-full max-w-md rounded-4xl border bg-background p-8 shadow-float sm:p-10", className)
  if (email.after !== null) return <section className={card}>{email.after}</section>
  return (
    <section aria-labelledby="signup-title" className={card}>
      <div className="flex flex-col gap-2 text-center">
        <h1 id="signup-title" className="font-heading text-3xl sm:text-4xl">
          {t.title}
        </h1>
        <p className="text-balance text-muted-foreground">{words.tagline}</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-8">{email.form}</div>
      <p className="mt-5 text-center text-xs text-balance text-muted-foreground">
        <AcceptTerms age />
      </p>

      <ProviderRow providers={providers} pending={pending} disabled={off} onSelect={start} />
      {!enabled && <p className="mt-4 text-center text-sm text-muted-foreground">{t.unavailable}</p>}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t.already}{" "}
        <Link href={loginHref} className="text-foreground underline underline-offset-4">
          {t.signIn}
        </Link>
      </p>
    </section>
  )
}
