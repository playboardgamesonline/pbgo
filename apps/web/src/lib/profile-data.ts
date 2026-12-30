import "server-only"
import { cache } from "react"
import { levelOf, noProfileDetails, parseProfileSegment, profileViewOf, type Account, type Handle, type Level, type ProfileDetails } from "@pbgo/accounts"
import { DEMO_TAG, isDemoAccount } from "@pbgo/accounts/demo"
import type { FriendRelation } from "@pbgo/core/lib/friends"
import { readRelation } from "@pbgo/core/server/friends"
import type { MemberCareer } from "@pbgo/core/server/standings"
import { ensureProfile, handleOf, readProfile, readProfileByHandle, readProfileDetails, readProfileXp, type ProfileWithDetails } from "@pbgo/core/server/profiles"
import { memberCareer, memberGames, type MemberGames } from "./member-games"
import { ownFriends, type ProfileFriend } from "./profile-friends"

// What the pages of a profile say (PLT-39, PLT-111): the member's own (`/me/profile`) and anybody's (`/player/<nickname>-<tag>`). A head (who and since when) and, unless the member hides them, their games.
// The profile is the database's (`@pbgo/core/server/profiles`), the games are the recorded ones (`member-games.ts`). The demo account is in no database: its profile is made up here.

/** What the top of a profile says. */
export type ProfileHead = {
  nickname: string
  /** Null for a member whose profile cannot be read (the profiles are not there yet): their name stands alone. */
  tag: number | null
  avatarUrl: string | null
  /** When the account was made, an ISO date; null when it is not known. */
  memberSince: string | null
  /** The member chose to show no games, no records and no ranks to the others (`pbgo_hide_history`). */
  hideHistory: boolean
  /** The member chose that only their friends see what their page says (`pbgo_private_profile`). */
  privateProfile: boolean
  /** What they say of themselves, to every visitor who sees the profile: pronouns, country, city, favourite games, bio, languages. Empty fields are for the page to leave out. */
  details: ProfileDetails
  /** Their level, from their experience (`profiles.xp`, 0 to begin with): a badge with the number, to every visitor. */
  level: Level
}

/** The experience of the demo account of development: the level of somebody who finished the games of its career. */
const DEMO_XP = 1400

const headOf = (record: ProfileWithDetails, xp: number): ProfileHead => ({ nickname: record.nickname, tag: record.tag, avatarUrl: record.avatarUrl, memberSince: record.createdAt, hideHistory: record.hideHistory, privateProfile: record.privateProfile, details: record.details, level: levelOf(xp) })

/** What the demo account of development says of itself: made up, like its profile, so that a page with everything filled in can be looked at. Games the hub's catalog lists, so that their covers come from it. */
const DEMO_DETAILS: ProfileDetails = { pronouns: "they/them", country: "FR", city: { name: "Lyon", country: "FR" }, favoriteGames: ["courtisans", "flip-7", "hanabi", "skyjo", "love-letter"], bio: "A made-up member, for the development browser.\nNothing here is kept.", languages: ["fr", "en"] }

/**
 * The head of a signed-in member's own profile: the profile they have (made on the spot if missing), else their account's name and picture with no tag (migration not applied, or unreadable: the cause is in the log). Read once per request.
 */
export const ownProfileHead = cache(async (account: Account): Promise<ProfileHead> => {
  const fallback: ProfileHead = { nickname: account.nickname, tag: null, avatarUrl: account.avatarUrl, memberSince: account.createdAt, hideHistory: account.preferences.hideHistory, privateProfile: account.preferences.privateProfile, details: noProfileDetails(), level: levelOf(0) }
  if (isDemoAccount(account)) return { ...fallback, tag: DEMO_TAG, details: DEMO_DETAILS, level: levelOf(DEMO_XP) }
  try {
    const record = await ensureProfile(account)
    if (!record) return fallback
    const [details, xp] = await Promise.all([readProfileDetails(account.id), readProfileXp(account.id)])
    return headOf({ ...record, details, privateProfile: account.preferences.privateProfile }, xp)
  } catch (error) {
    console.error("The profile of a member could not be read", error instanceof Error ? error.message : error)
    return fallback
  }
})

/** The handle that names a member's own profile, null while it has no tag. */
export const handleOfHead = (head: ProfileHead): Handle | null => (head.tag === null ? null : { nickname: head.nickname, tag: head.tag })

/** A profile as a page draws it. */
export type ProfilePage = {
  head: ProfileHead
  /** The visitor is looking at their own profile: they see everything, hidden or not, and can edit it. */
  own: boolean
  /** Their games, records and ranks; null for the profile of a member who keeps them private, as far as another visitor is concerned. */
  games: MemberGames | null
  /** What they played over the last weeks and the people they play with, shown with the games and private with them: null when `games` is. */
  career: MemberCareer | null
  /** The profile is private and the visitor is not a friend: the head says who the member is, with none of their details, and the page says that the rest is for their friends. */
  closed: boolean
  /** What is between the visitor and the member (PLT-23), for the "Add friend" button: null for a visitor who is not signed in and for the member's own profile. A member who blocked the visitor is `none`, as far as the visitor can tell. */
  relation: FriendRelation | null
  /** The member's friends, on their own profile alone (`/me/profile`, and their `/player/<handle>` when they open it): another visitor is never given a list of friends, and the database is not asked for one. Null where they could not be read, the zone is then left out; absent on anybody else's profile. */
  friends?: readonly ProfileFriend[] | null
}

/** What is between a signed-in visitor and the member that owns a profile. The demo account is in no database, so it has no friends: `none`. Where the database cannot say, `none` too (the cause is in the log): the button then offers to add, and the server decides. */
async function relationTo(viewer: Account | null, ownerId: string): Promise<FriendRelation | null> {
  if (!viewer) return null
  if (isDemoAccount(viewer)) return "none"
  try {
    return await readRelation(viewer.id, ownerId)
  } catch (error) {
    console.error("What is between a visitor and a member could not be read", error instanceof Error ? error.message : error)
    return "none"
  }
}

const sameHandle = (a: Handle, b: Handle): boolean => a.nickname.toLowerCase() === b.nickname.toLowerCase() && a.tag === b.tag

/**
 * The profile that goes by this handle, as `viewer` sees it, or null (the hub's 404). A private profile is for the member and their friends: anybody else is given its head alone, with no details, and a page that says so (`closed`). A member whose activity is private shows no games to another visitor, a friend included: `games` and `career` are null and the database is not asked for them. The member sees everything, and their friends: no other visitor is given a list of friends, and the roster is read for the visitor's own account, only when the visitor is the member. At most `limit` games are listed. Throws what the database says.
 */
export async function profilePage(handle: Handle, viewer: Account | null, limit: number): Promise<ProfilePage | null> {
  if (viewer && isDemoAccount(viewer)) {
    const head = await ownProfileHead(viewer)
    if (head.tag !== null && sameHandle(handle, { nickname: head.nickname, tag: head.tag })) {
      const [games, career, friends] = await Promise.all([memberGames(viewer, limit), memberCareer(viewer), ownFriends(viewer)])
      return { head, own: true, games, career, closed: false, relation: null, friends }
    }
  }
  const record = await readProfileByHandle(handle)
  if (!record) return null
  const relating = viewer?.id === record.userId ? null : relationTo(viewer, record.userId)
  // Whether they are friends is waited for only where it decides what the page shows
  const { own, showProfile, showGames } = profileViewOf(record, viewer, record.privateProfile && (await relating) === "friends")
  const [games, career, relation, xp, friends] = await Promise.all([
    showGames ? memberGames({ id: record.userId }, limit) : null,
    showGames ? memberCareer({ id: record.userId }) : null,
    relating,
    readProfileXp(record.userId),
    // `own` says the visitor is the member, so the roster that is read is the visitor's own and nobody else's
    own && viewer ? ownFriends(viewer) : undefined,
  ])
  return { head: headOf(showProfile ? record : { ...record, details: noProfileDetails() }, xp), own, games, career, closed: !showProfile, relation, ...(friends === undefined ? {} : { friends }) }
}

/**
 * The whole profile of a member, whatever they keep private, for the gamemaster alone (`/gamemaster/players/<nickname>-<tag>`, or the id of the account, which still finds a member who changed name): the caller checks the session first (`isAdmin`). The Privacy Policy says that the person who runs the site can read the database. No list of friends: only the member has it. Null when no member goes by it.
 */
export async function wholeProfile(segment: string, limit: number): Promise<{ head: ProfileHead; games: MemberGames; career: MemberCareer | null } | null> {
  const byId = /^[0-9a-f-]{36}$/i.test(segment) ? await readProfile(segment) : null
  const handle = byId ? handleOf(byId) : parseProfileSegment(segment)
  const record = handle && (await readProfileByHandle(handle))
  if (!record) return null
  const [games, career, xp] = await Promise.all([memberGames({ id: record.userId }, limit), memberCareer({ id: record.userId }), readProfileXp(record.userId)])
  return { head: headOf(record, xp), games, career }
}
