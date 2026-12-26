import { redirect } from "next/navigation"
import { safeNext } from "@pbgo/accounts"
import { supabaseAuthConfig } from "@pbgo/accounts/config"
import { getSessionState, signInProviders } from "@pbgo/accounts/server"
import { AuthShell } from "@/components/auth-shell"
import { LoginCard, type LoginProblem } from "@/components/login-card"
import { MfaChallengeCard } from "@/components/mfa-challenge-card"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

const PROBLEMS: readonly string[] = ["signin", "closed", "confirm"] satisfies LoginProblem[]

/**
 * The login in a language of the hub (`/login`, `/fr/login`), for a member and a newcomer alike: an e-mail address alone, which receives a code, or the providers it offers (`signInProviders`: Google and Discord when the project has switched them on, Steam when the server is set up for it; Twitch is only linked), in a page of its own (`AuthShell`: no navbar, the logo alone, a quiet foot). `/signup`, its former other half, leads here (`next.config.ts`). `next` is the page the visitor asked for (they come back
 * to it, `safeNext`), `error` is a provider that did not work (`signin`), an account that its member closed (`closed`, PLT-36) or a link of the e-mail that did not work (`confirm`, from `/auth/confirm`). A visitor who is signed in already has nothing to do here and goes to where they were going. One who has signed in with a first factor, whichever way, and whose account asks for a second (multi-factor
 * authentication, PLT-129) is not signed in yet: the card is the one that asks for the code of their authenticator app (`MfaChallengeCard`), and the same page takes them on to `next` once they give it. The page reads the
 * session, so it is rendered per request; the proxy renews that session first (`proxy.ts`, which matches the addresses in every language).
 */
export async function LoginView({ next, error, locale }: { next?: string; error?: string; locale: SiteLocale }) {
  const target = safeNext(next)
  const [{ account, secondStep }, providers] = await Promise.all([getSessionState(), signInProviders()])
  if (account) redirect(target)
  // Of what the home says under its title: that it is free, and on what it is played
  const [free, , , devices] = HUB_TEXTS[locale].home.perks

  return (
    <AuthShell locale={locale}>
      {secondStep ? (
        <MfaChallengeCard next={target} />
      ) : (
        <LoginCard next={target} perks={[free, devices]} enabled={supabaseAuthConfig() !== null} providers={providers} problem={PROBLEMS.includes(error ?? "") ? (error as LoginProblem) : null} />
      )}
    </AuthShell>
  )
}
