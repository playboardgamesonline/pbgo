import { requireAccount } from "@pbgo/accounts/server"
import { ProfileSections } from "@/components/profile-sections"
import { ProfileViewed } from "@/components/profile-viewed"
import { memberCareer, memberGames } from "@/lib/member-games"
import { ownProfileHead } from "@/lib/profile-data"
import { ownFriends } from "@/lib/profile-friends"
import { memberLocale } from "@/lib/i18n/member-locale"

/** How many of the latest games the profile lists. */
const RECENT_GAMES = 7

/**
 * The member's own profile. It uses the same parts as a public profile (`ProfileSections`) but shows everything, hidden or not, and their friends, which no other visitor sees. It lists the last seven games and links to the whole history (`/me/career`). The games are the recorded ones (PLT-13).
 */
export default async function ProfilePage() {
  const account = await requireAccount("/me/profile")
  const [head, games, career, friends] = await Promise.all([ownProfileHead(account), memberGames(account, RECENT_GAMES), memberCareer(account), ownFriends(account)])
  return (
    <>
      <ProfileSections details={head.details} games={games} career={career} own hideHistory={head.hideHistory} privateProfile={head.privateProfile} friends={friends} recent={RECENT_GAMES} allGamesHref="/me/career" timeFormat={account.preferences.timeFormat} locale={await memberLocale()} />
      <ProfileViewed own hidden={head.hideHistory} from="account" />
    </>
  )
}
