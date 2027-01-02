// What a visitor looks for and the platform does not have: the games of BoardGameGeek under the results of the hub's search, the ones they say they would like to play here, and the words typed. Pure: the browser and the server both read it.

/** A game of BoardGameGeek that the platform does not have, as the search lists it. `picture`: whether BoardGameGeek has one, which our server serves (`bggPictureUrl`). */
export type BggGame = { id: number; name: string; year: number | null; players: { min: number; max: number | null } | null; duration: number | null; picture: boolean }

/** From how many letters BoardGameGeek is asked, how much of a text is, and how many of its games are listed. */
export const BGG_QUERY_MIN = 3
export const BGG_QUERY_MAX = 60
export const BGG_RESULTS = 4

/** The picture of one of those games, from our own server: a visitor's browser never talks to BoardGameGeek. */
export const bggPictureUrl = (id: number) => `/api/hub/bgg/${id}/picture`

/** An id of BoardGameGeek: a whole number that its column can hold. */
export const isBggId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) < 2_147_483_647

/** What a guest's device is known by to the wishes: a random UUID it makes at the first press. */
export const isWishKey = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)

/** What a search found: a game to play, only games to come, only games of BoardGameGeek, or nothing. */
export const SEARCH_FINDS = ["live", "soon", "elsewhere", "nothing"] as const
export type SearchFind = (typeof SEARCH_FINDS)[number]
export const isSearchFind = (value: unknown): value is SearchFind => SEARCH_FINDS.includes(value as SearchFind)

/** A text as it is asked of BoardGameGeek and counted: lower case, single spaces, cut at `BGG_QUERY_MAX`. */
export const searchWords = (text: string): string => Array.from(text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim()).slice(0, BGG_QUERY_MAX).join("").trim()

/**
 * The words of a search as they are counted, or null when they are not kept: fewer than two letters, or something that looks like it says who somebody is rather than what they look for (an address, a link, a long number), which people do paste into a search.
 */
export function countedTerm(text: unknown): string | null {
  if (typeof text !== "string") return null
  const words = searchWords(text)
  if (Array.from(words).length < 2 || /@|:\/\/|www\./.test(words) || words.replace(/[\s.()+-]/g, "").match(/\d{6,}/)) return null
  return words
}
