import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { EditProfileButton } from "@/components/edit-profile-button"
import { ProfileHeader } from "@/components/profile-header"
import { SpaceLinks } from "@/components/space-links"
import ProfilePage from "@/app/(hub)/me/profile/page"
import { memberLocale } from "@/lib/i18n/member-locale"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { ownProfileHead } from "@/lib/profile-data"

/** The member's profile in their space on a phone (`MemberSpace`): the head of their profile, centred, with the button that edits it, what the page of the profile says (`/me/profile`), then the links that the account menu has on a wider screen. */
export default async function SpaceProfile() {
  const account = await requireAccount("/me/profile")
  const [head, locale] = await Promise.all([ownProfileHead(account), memberLocale()])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto overscroll-contain px-4 pt-2 pb-[calc(--spacing(8)+env(safe-area-inset-bottom))]">
      <ProfileHeader head={head} note={isDemoAccount(account) ? PROFILE_TEXTS[locale].demoNote : undefined} locale={locale} centered>
        <EditProfileButton head={head} account={account} address="me" />
      </ProfileHeader>
      <ProfilePage />
      <SpaceLinks />
    </div>
  )
}
