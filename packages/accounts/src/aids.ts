// The aids a member switched off: the helpers of the in-game screen (what a card does, above the hand; the notes of Hanabi; the values a Guard can still
// name…) are on for everyone until a player turns one off for themselves. A choice is global: an aid switched off is off in every game that has it.
// Kept on the account under a key of ours, `pbgo_aids_off` (`./preferences` says why the keys carry `pbgo_`), as the list of the ids of the aids
// switched off: `["card-powers"]`. Pure, with no import, so that the browser, the server and the tests read it the same way; the device keeps the same
// list for a guest (`@pbgo/core/lib/aids`).

/** The key of `user_metadata` that holds the aids a member switched off. */
export const AIDS_KEY = "pbgo_aids_off"

/** The ids of the aids switched off, in the order they were switched off. */
export type AidsOff = readonly string[]

/** What an id of an aid looks like: lowercase words joined by dashes, as the keys of the Studio's helpers are. */
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The most aids the list keeps, and the longest id: anyone can write their own `user_metadata`, so what is read is bounded. */
const MAX_AIDS = 64
const MAX_ID = 40

const isId = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_ID && ID.test(value)

/** What a value holds of the aids switched off, cleaned: only ids, each once, nothing past the bound. Anything that is not a list (a value written by hand, a storage that holds something else) reads as none switched off. */
export function cleanAidsOff(value: unknown): AidsOff {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(isId))].slice(0, MAX_AIDS)
}

/** The aids a member switched off, or null when their account holds no choice at all (they never touched one): a device that has some then gives them to the account (`@pbgo/core`'s sync). */
export function aidsOffOf(user: { user_metadata?: Record<string, unknown> | null }): AidsOff | null {
  const value = user.user_metadata?.[AIDS_KEY]
  return value === undefined || value === null ? null : cleanAidsOff(value)
}

/** Whether an aid is on for the player: every aid is, until they switch it off. */
export const isAidOn = (off: AidsOff | null | undefined, aid: string): boolean => !(off ?? []).includes(aid)

/** The aids switched off once one of them is switched on or off: a new list, the others untouched. */
export function withAid(off: AidsOff | null | undefined, aid: string, on: boolean): AidsOff {
  const current = off ?? []
  return on ? current.filter((id) => id !== aid) : current.includes(aid) ? current : [...current, aid]
}

/** Whether two sets of choices say the same thing, whatever their order. */
export function sameAidsOff(a: AidsOff | null | undefined, b: AidsOff | null | undefined): boolean {
  const x = a ?? []
  const y = b ?? []
  return x.length === y.length && x.every((id) => y.includes(id))
}
