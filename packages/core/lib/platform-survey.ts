/**
 * When the hub asks a signed-in member how they like the platform (the web app's `PlatformSurvey`, PostHog survey "Platform: member satisfaction (CSAT)"): only after a real use of the site, then rarely, and never again on a device that
 * leaves it unanswered a few times. What the device did and was asked is kept in its `localStorage` (`PLATFORM_SURVEY_STORAGE_KEY`): the games it finished at a seat (counted by the end of a game, `platformGameFinished`), the days it
 * opened the hub signed in, and when it was asked. A member asked on two devices is asked twice at the most. Pure: the dates are handed in.
 */

const DAY = 24 * 60 * 60 * 1000

/** The rules, in one place. */
export const PLATFORM_SURVEY_RULES = {
  /** Games finished at a seat on this device before the first question: a member who never played has nothing to judge. */
  minGames: 2,
  /** Different days the hub was opened signed in before the first question: not on the evening of the sign-up. */
  minDays: 2,
  /** After an answer, before the next question. */
  afterAnswerMs: 90 * DAY,
  /** After a question left unanswered, before the next one. */
  afterIgnoredMs: 30 * DAY,
  /** The question closed or left unanswered this many times in a row: never asked again on this device. */
  ignoredInARow: 2,
  /** Neither survey comes up this soon after the other (the rating of the end of a game, `session-rating.ts`): never two questions close together. */
  quietMs: 2 * DAY,
} as const

/** The key of `localStorage` that holds `PlatformSurveyMemory`. */
export const PLATFORM_SURVEY_STORAGE_KEY = "pbgo:platform-survey"

export type PlatformSurveyMemory = {
  /** Games finished at a seat on this device. */
  games: number
  /** The code of the last game counted, so that a page reloaded on its end does not count it twice. */
  lastGame: string | null
  /** Different days the hub was opened signed in, and the last of them (`YYYY-MM-DD`, the device's own calendar). */
  days: number
  lastDay: string | null
  /** When the question last came up, and whether that time was answered. */
  asked: number | null
  answered: boolean
  /** Questions left unanswered in a row. */
  ignored: number
}

export const EMPTY_PLATFORM_SURVEY_MEMORY: PlatformSurveyMemory = { games: 0, lastGame: null, days: 0, lastDay: null, asked: null, answered: false, ignored: 0 }

/** The day of `now` on the device's calendar. */
export function dayOf(now: number): string {
  const date = new Date(now)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/** Whether the hub asks now. `ratingAsked` is when the end of a game last asked for a rating on this device (null: never). */
export function shouldAskPlatformSurvey(memory: PlatformSurveyMemory, now: number, ratingAsked: number | null): boolean {
  const rules = PLATFORM_SURVEY_RULES
  if (memory.ignored >= rules.ignoredInARow) return false
  if (memory.games < rules.minGames || memory.days < rules.minDays) return false
  if (ratingAsked !== null && now - ratingAsked < rules.quietMs) return false
  if (memory.asked === null) return true
  return now - memory.asked >= (memory.answered ? rules.afterAnswerMs : rules.afterIgnoredMs)
}

/** Whether the platform's question came up too recently for another survey (the end of a game's rating) to come up now. */
export function platformSurveyRecent(memory: PlatformSurveyMemory, now: number): boolean {
  return memory.asked !== null && now - memory.asked < PLATFORM_SURVEY_RULES.quietMs
}

/** The hub was opened signed in: one more day of use when it is a new day. */
export function platformDayActive(memory: PlatformSurveyMemory, now: number): PlatformSurveyMemory {
  const day = dayOf(now)
  return memory.lastDay === day ? memory : { ...memory, days: memory.days + 1, lastDay: day }
}

/** A game ended for a player seated at it: one more game, once per table. */
export function platformGameFinished(memory: PlatformSurveyMemory, code: string): PlatformSurveyMemory {
  return memory.lastGame === code ? memory : { ...memory, games: memory.games + 1, lastGame: code }
}

/** The question came up: it counts as not answered until a mark is given, so a page closed on it counts too. */
export function platformSurveyShown(memory: PlatformSurveyMemory, now: number): PlatformSurveyMemory {
  return { ...memory, asked: now, answered: false, ignored: memory.ignored + 1 }
}

/** A mark was given. */
export function platformSurveyAnswered(memory: PlatformSurveyMemory): PlatformSurveyMemory {
  return { ...memory, answered: true, ignored: 0 }
}

/** What a stored value says, or the empty memory for a value that is missing or not one. */
export function parsePlatformSurveyMemory(raw: string | null): PlatformSurveyMemory {
  if (!raw) return EMPTY_PLATFORM_SURVEY_MEMORY
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof PlatformSurveyMemory, unknown>>
    const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0)
    const text = (s: unknown) => (typeof s === "string" ? s : null)
    return {
      games: count(value.games),
      lastGame: text(value.lastGame),
      days: count(value.days),
      lastDay: text(value.lastDay),
      asked: typeof value.asked === "number" && Number.isFinite(value.asked) ? value.asked : null,
      answered: value.answered === true,
      ignored: count(value.ignored),
    }
  } catch {
    return EMPTY_PLATFORM_SURVEY_MEMORY
  }
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

/** What this device remembers (empty when its storage cannot be read: then it is never asked, since it has no use counted). */
export function readPlatformSurveyMemory(): PlatformSurveyMemory {
  try {
    return parsePlatformSurveyMemory(storage()?.getItem(PLATFORM_SURVEY_STORAGE_KEY) ?? null)
  } catch {
    return EMPTY_PLATFORM_SURVEY_MEMORY
  }
}

export function writePlatformSurveyMemory(memory: PlatformSurveyMemory): void {
  try {
    storage()?.setItem(PLATFORM_SURVEY_STORAGE_KEY, JSON.stringify(memory))
  } catch {
    // A storage that refuses (private browsing, full): nothing is counted, so nothing is asked
  }
}

/** Counts a finished game on this device (the end of a game calls it for a player seated at the table). */
export function countPlatformGame(code: string): void {
  writePlatformSurveyMemory(platformGameFinished(readPlatformSurveyMemory(), code))
}
