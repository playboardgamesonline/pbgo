import { redirect } from "next/navigation"
import { safeNext } from "@pbgo/accounts"
import { supabaseAuthConfig } from "@pbgo/accounts/config"
import { getAccount, signInProviders } from "@pbgo/accounts/server"
import { AuthShell } from "@/components/auth-shell"
import { SignupCard } from "@/components/signup-card"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

/**
 * The sign-up page in a language of the hub (`/signup`, `/fr/signup`), in the same frame as the sign-in's (`AuthShell`: no navbar, the logo alone, the lettering of the brand behind the card, a quiet foot): an e-mail address alone, which receives a code, or the providers it offers (`signInProviders`: Google and Discord when the project has switched them on, Steam when the server is set up for it; Twitch is only linked), which make an account too. `next` is the page the visitor asked for (they come back
 * to it, `safeNext`), `error=confirm` is a link of the confirmation e-mail that did not work (`/auth/confirm` sends the visitor to the English page). A visitor who is signed in already has nothing to do here and goes to where they were
 * going. The page reads the session, so it is rendered per request; the proxy renews that session first (`proxy.ts`). It is `noindex` and out of the sitemap, like the sign-in.
 */
export async function SignupView({ next, error, locale }: { next?: string; error?: string; locale: SiteLocale }) {
  const target = safeNext(next)
  const [account, providers] = await Promise.all([getAccount(), signInProviders()])
  if (account) redirect(target)
  // Of what the home says under its title: that it is free, and on what it is played
  const [free, , , devices] = HUB_TEXTS[locale].home.perks

  return (
    <AuthShell locale={locale}>
      <SignupCard perks={[free, devices]} next={target} enabled={supabaseAuthConfig() !== null} providers={providers} linkFailed={error === "confirm"} />
    </AuthShell>
  )
}
