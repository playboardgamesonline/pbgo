/**
 * When the end of a game asks the player to rate it (`SessionRating`): the first time this device finishes a game, then rarely. What the device was asked is kept in its `localStorage` (`RATING_STORAGE_KEY`), for a guest as for a member: a
 * guest has no account to keep it on, and a member asked on two devices is asked twice at the most. Pure: the dates are handed in.
 */

const DAY = 24 * 60 * 60 * 1000

/** The rules, in one place. */
export const RATING_RULES = {
  /** Between two questions, whatever the games: a newcomer who tries three games in an evening is asked once. */
  gapMs: 4 * DAY,
  /** Before the same game is asked about again, once it has been: a week while there are few answers (the owner, 2026-12-30), to be raised to 15 days, then more, as they come in. */
  againMs: 7 * DAY,
  /** A game whose question was closed or left unanswered this many times is never asked about again. */
  ignoredPerGame: 2,
  /** The question closed or left unanswered this many times in a row, whatever the games: never asked again on this device. */
  ignoredInARow: 3,
} as const

/** The key of `localStorage` that holds `RatingMemory`. */
export const RATING_STORAGE_KEY = "pbgo:session-rating"

/** What the device remembers: when it was last asked, and for each game when it was last asked and how many times in a row it was not answered. */
export type RatingMemory = {
  last: number | null
  ignored: number
  games: Record<string, { asked: number; ignored: number }>
}

export const EMPTY_RATING_MEMORY: RatingMemory = { last: null, ignored: 0, games: {} }

/** Whether the end of a game of `game` asks now. */
export function shouldAskRating(memory: RatingMemory, game: string, now: number): boolean {
  if (memory.ignored >= RATING_RULES.ignoredInARow) return false
  if (memory.last !== null && now - memory.last < RATING_RULES.gapMs) return false
  const seen = memory.games[game]
  if (!seen) return true
  return seen.ignored < RATING_RULES.ignoredPerGame && now - seen.asked >= RATING_RULES.againMs
}

/** The question came up: it counts as not answered until a mark is given, so a page closed on it counts too. */
export function ratingShown(memory: RatingMemory, game: string, now: number): RatingMemory {
  const seen = memory.games[game]
  return { last: now, ignored: memory.ignored + 1, games: { ...memory.games, [game]: { asked: now, ignored: (seen?.ignored ?? 0) + 1 } } }
}

/** A mark was given: the question was answered, so nothing counts as ignored any more. */
export function ratingAnswered(memory: RatingMemory, game: string): RatingMemory {
  const seen = memory.games[game]
  return { ...memory, ignored: 0, games: seen ? { ...memory.games, [game]: { ...seen, ignored: 0 } } : memory.games }
}

/** What a stored value says, or the empty memory for a value that is missing or not one (an older shape, an edit by hand). */
export function parseRatingMemory(raw: string | null): RatingMemory {
  if (!raw) return EMPTY_RATING_MEMORY
  try {
    const value = JSON.parse(raw) as Partial<RatingMemory>
    const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : 0)
    const games: RatingMemory["games"] = {}
    if (value.games && typeof value.games === "object") {
      for (const [slug, seen] of Object.entries(value.games)) {
        if (seen && typeof seen === "object") games[slug] = { asked: count((seen as { asked?: unknown }).asked), ignored: count((seen as { ignored?: unknown }).ignored) }
      }
    }
    return { last: typeof value.last === "number" ? value.last : null, ignored: count(value.ignored), games }
  } catch {
    return EMPTY_RATING_MEMORY
  }
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

/** What this device remembers (empty when its storage cannot be read: then it is asked as a newcomer, and nothing is kept). */
export function readRatingMemory(): RatingMemory {
  try {
    return parseRatingMemory(storage()?.getItem(RATING_STORAGE_KEY) ?? null)
  } catch {
    return EMPTY_RATING_MEMORY
  }
}

export function writeRatingMemory(memory: RatingMemory): void {
  try {
    storage()?.setItem(RATING_STORAGE_KEY, JSON.stringify(memory))
  } catch {
    // A storage that refuses (private browsing, full): the question may come back sooner, nothing breaks
  }
}
