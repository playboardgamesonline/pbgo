import { HoverLink as Link } from "@/components/hover-link"
import type { ReactNode } from "react"
import { profilePath } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { Button } from "@pbgo/ui/platform/button"
import { AccountShell } from "@/components/account-shell"
import { EditProfileButton } from "@/components/edit-profile-button"
import { ProfileHeader } from "@/components/profile-header"
import { handleOfHead, ownProfileHead } from "@/lib/profile-data"
import { memberLocale } from "@/lib/i18n/member-locale"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"

/**
 * The frame of the member's own profile (`/me/profile`): the same head as a public profile (`ProfileHeader`), buttons to edit it (the window of `EditProfileDialog`) and to open the public page, and the page under it. There are no tabs.
 */
export default async function ProfileLayout({ children }: Readonly<{ children: ReactNode }>) {
  const account = await requireAccount("/me/profile")
  const head = await ownProfileHead(account)
  const handle = handleOfHead(head)
  const locale = await memberLocale()
  const t = PROFILE_TEXTS[locale]
  return (
    <AccountShell wide>
      <ProfileHeader head={head} note={isDemoAccount(account) ? t.demoNote : undefined} locale={locale}>
        <EditProfileButton head={head} account={account} address="me" />
        {handle && (
          <Button asChild variant="outline">
            <Link href={profilePath(handle, "account")}>{t.viewPublic}</Link>
          </Button>
        )}
      </ProfileHeader>
      <div className="mt-6">{children}</div>
    </AccountShell>
  )
}
