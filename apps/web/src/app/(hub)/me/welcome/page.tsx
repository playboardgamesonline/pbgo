import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { after } from "next/server"
import { WELCOME_PATH, firstAvatarOf, safeNext } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { AuthShell } from "@/components/auth-shell"
import { WelcomeForm } from "@/components/welcome-form"
import { memberLocale } from "@/lib/i18n/member-locale"
import { WELCOME_TEXTS } from "@/lib/i18n/welcome"
import { ownProfileHead } from "@/lib/profile-data"
import { announceSignup } from "@/lib/signup-notice"

export async function generateMetadata(): Promise<Metadata> {
  return { title: WELCOME_TEXTS[await memberLocale()].title, robots: { index: false, follow: false } }
}

/**
 * The first page of a new account, which every sign-in that makes one leads to (`welcomePath`), in the frame of the sign-in (`AuthShell`): its picture, its username, its tag and the box of the newsletter, then on to `next`, the page the visitor was going to. A name that a provider gave is
 * there already; an account made with an e-mail address starts with the beginning of that address, which nobody means to show the other players, so its field is empty. An account with no picture starts on one of the platform's characters. A profile that cannot be read has nothing to edit: the page goes on to `next`.
 */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const account = await requireAccount(WELCOME_PATH)
  const [head, locale] = await Promise.all([ownProfileHead(account), memberLocale()])
  const fromAddress = account.email !== null && account.nickname === account.email.split("@")[0]
  // The one page that every new account goes through, whatever its way in
  after(() => announceSignup(account, { next, name: fromAddress ? null : account.nickname }))
  if (head.tag === null) redirect(next)

  return (
    <AuthShell locale={locale}>
      <WelcomeForm
        next={next}
        nickname={fromAddress ? "" : head.nickname}
        tag={head.tag}
        avatar={account.avatar}
        startsOn={account.avatar ?? (account.providerAvatarUrl ? null : firstAvatarOf(account.id))}
        ownPicture={account.providerAvatarUrl}
        newsletter={account.email !== null}
        demo={isDemoAccount(account)}
      />
    </AuthShell>
  )
}
