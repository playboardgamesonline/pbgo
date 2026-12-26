// The pictures of the platform that a member can wear in place of the one their provider gives: a few characters, each named by one word that is kept on the account and never changes. Pure, so that the browser, the server and the tests read it the same way.

/** The characters, in the order they are offered. A new one is a word here, its picture beside the route that serves them (`/api/hub/avatar/<id>`) and its name in each language. */
export const AVATARS = ["knight", "pirate", "astronaut", "fox", "wizard", "queen", "samurai", "cat"] as const

export type AvatarId = (typeof AVATARS)[number]

/** The key of `user_metadata` that holds the one a member chose. It is ours, so a provider's sign-in leaves it as it is, and it is what the database reads too (`profile_picture_of`, migration 0042). */
export const AVATAR_KEY = "pbgo_avatar"

/** Whether a value is one of the characters (the key holds anything the member wrote). */
export const isAvatar = (value: unknown): value is AvatarId => typeof value === "string" && (AVATARS as readonly string[]).includes(value)

/** The character a member chose, or null when they wear their provider's picture. */
export function avatarOf(user: { user_metadata?: Record<string, unknown> | null }): AvatarId | null {
  const value = user.user_metadata?.[AVATAR_KEY]
  return isAvatar(value) ? value : null
}

/** Where a character's picture is on this site. */
export const avatarPath = (avatar: AvatarId): string => `/api/hub/avatar/${avatar}`

/** The whole address of a character's picture, as a profile and a seat keep it: always the one of production, which the database writes too, so that a copy made on a preview is good everywhere. */
export const avatarUrlOf = (avatar: AvatarId): string => `https://playboardgamesonline.app${avatarPath(avatar)}`

/** The character a new account with no picture starts on, always the same for one account: a table of newcomers does not wear one face. */
export function firstAvatarOf(accountId: string): AvatarId {
  let sum = 0
  for (const letter of accountId) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0
  return AVATARS[sum % AVATARS.length]!
}
