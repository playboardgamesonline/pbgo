import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { profilePath } from "@pbgo/accounts"
import { GAMEMASTER_PATH, LOGIN_PATH } from "@pbgo/core/lib/admin-nav"
import { PlatformFrame } from "@pbgo/core/pages/admin/platform"
import { isAdmin } from "@pbgo/core/server/admin"
import { GAMES } from "@pbgo/games/registry"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { ProfileHeader } from "@/components/profile-header"
import { ProfileSections } from "@/components/profile-sections"
import { wholeProfile } from "@/lib/profile-data"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Player" }

/** How many of the latest games the page lists. */
const RECENT_GAMES = 50

/**
 * `/gamemaster/players/<nickname>-<tag>` (or the id of the account): a member's whole profile, drawn with the parts of the public one, what they keep private included, with badges that say what the others do not see.
 * The session is checked before anything is read.
 */
export default async function GamemasterPlayer({ params }: PageProps<"/gamemaster/players/[handle]">) {
  const { handle } = await params
  const list = `${GAMEMASTER_PATH}/players`
  if (!(await isAdmin())) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(list)}`)
  const profile = await wholeProfile(handle, RECENT_GAMES)
  if (!profile) notFound()
  const { head, games, career } = profile
  return (
    <PlatformFrame
      games={GAMES}
      page="players"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href={list}>All players</Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-8">
        <ProfileHeader head={head}>
          {head.privateProfile && <Badge variant="outline">Private profile</Badge>}
          {head.hideHistory && <Badge variant="outline">Private activity</Badge>}
          {head.tag !== null && (
            <Button asChild variant="outline" size="sm">
              <a href={profilePath({ nickname: head.nickname, tag: head.tag })} target="_blank" rel="noreferrer">
                What the others see
              </a>
            </Button>
          )}
        </ProfileHeader>
        <ProfileSections details={head.details} games={games} career={career} own={false} nickname={head.nickname} hideHistory={head.hideHistory} privateProfile={head.privateProfile} recent={RECENT_GAMES} />
      </div>
    </PlatformFrame>
  )
}
