// The aids a member switched off, game by game: the helpers of the in-game screen (what a card does, above the hand; the notes of Hanabi; the values a Guard
// can still name…) are on for everyone until a player turns one off for themselves, in one game. Kept on the account under a key of ours, `pbgo_aids_off`
// (`./preferences` says why the keys carry `pbgo_`), as an object of the slugs of the games to the ids of the aids switched off in each: `{ courtisans: ["card-powers"] }`.
// Pure, with no import, so that the browser, the server and the tests read it the same way; the device keeps the same object for a guest (`@pbgo/core/lib/aids`).

/** The key of `user_metadata` that holds the aids a member switched off. */
export const AIDS_KEY = "pbgo_aids_off"

/** The aids switched off, by the slug of their game: the ids of each game's aids, in the order they were switched off. A game with none is not a key. */
export type AidsOff = Readonly<Record<string, readonly string[]>>

/** What an id of a game or of an aid looks like: lowercase words joined by dashes, as the slugs of the registry and the keys of the Studio's helpers are. */
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The most games and the most aids of one game the object keeps: anyone can write their own `user_metadata`, so what is read is bounded. */
const MAX_GAMES = 100
const MAX_AIDS = 16
const MAX_ID = 40

const isId = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_ID && ID.test(value)

/**
 * What a value holds of the aids switched off, cleaned: only the games and the aids that are ids, each aid once, no game with none, and nothing past the bounds. Anything that is not an object
 * (a value written by hand, a storage that holds something else) reads as none switched off.
 */
export function cleanAidsOff(value: unknown): AidsOff {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {}
  const off: Record<string, string[]> = {}
  for (const [game, aids] of Object.entries(value as Record<string, unknown>).slice(0, MAX_GAMES)) {
    if (!isId(game) || !Array.isArray(aids)) continue
    const ids = [...new Set(aids.filter(isId))].slice(0, MAX_AIDS)
    if (ids.length) off[game] = ids
  }
  return off
}

/** The aids a member switched off, or null when their account holds no choice at all (they never touched one): a device that has some then gives them to the account (`@pbgo/core`'s sync). */
export function aidsOffOf(user: { user_metadata?: Record<string, unknown> | null }): AidsOff | null {
  const value = user.user_metadata?.[AIDS_KEY]
  return value === undefined || value === null ? null : cleanAidsOff(value)
}

/** Whether an aid of a game is on for the player: every aid is, until they switch it off. */
export const isAidOn = (off: AidsOff | null | undefined, game: string, aid: string): boolean => !(off?.[game] ?? []).includes(aid)

/** The aids switched off once one of them is switched on or off: a new object, the others untouched, and a game left with none is no key. */
export function withAid(off: AidsOff | null | undefined, game: string, aid: string, on: boolean): AidsOff {
  const current = off?.[game] ?? []
  const next = on ? current.filter((id) => id !== aid) : current.includes(aid) ? current : [...current, aid]
  const { [game]: _dropped, ...others } = off ?? {}
  return next.length ? { ...others, [game]: next } : others
}

/** Whether two sets of choices say the same thing, whatever the order of their games and aids. */
export function sameAidsOff(a: AidsOff | null | undefined, b: AidsOff | null | undefined): boolean {
  const left = a ?? {}
  const right = b ?? {}
  const games = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const game of games) {
    const x = left[game] ?? []
    const y = right[game] ?? []
    if (x.length !== y.length || x.some((id) => !y.includes(id))) return false
  }
  return true
}
