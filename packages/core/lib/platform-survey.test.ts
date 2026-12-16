import { describe, expect, it } from "vitest"
import {
  EMPTY_PLATFORM_SURVEY_MEMORY as EMPTY,
  PLATFORM_SURVEY_RULES as RULES,
  dayOf,
  parsePlatformSurveyMemory,
  platformDayActive,
  platformGameFinished,
  platformSurveyAnswered,
  platformSurveyRecent,
  platformSurveyShown,
  shouldAskPlatformSurvey,
} from "./platform-survey"

const DAY = 24 * 60 * 60 * 1000
const T0 = new Date(2026, 11, 16, 12).getTime()
/** A member who played enough on enough days to be asked. */
const used = { ...EMPTY, games: RULES.minGames, days: RULES.minDays, lastDay: dayOf(T0) }

describe("shouldAskPlatformSurvey", () => {
  it("waits for a real use: games finished and more than one day", () => {
    expect(shouldAskPlatformSurvey(EMPTY, T0, null)).toBe(false)
    expect(shouldAskPlatformSurvey({ ...used, games: RULES.minGames - 1 }, T0, null)).toBe(false)
    expect(shouldAskPlatformSurvey({ ...used, days: 1 }, T0, null)).toBe(false)
    expect(shouldAskPlatformSurvey(used, T0, null)).toBe(true)
  })

  it("never comes right after the rating of a game", () => {
    expect(shouldAskPlatformSurvey(used, T0, T0 - DAY)).toBe(false)
    expect(shouldAskPlatformSurvey(used, T0, T0 - RULES.quietMs)).toBe(true)
  })

  it("asks again months after an answer, a month after a question left unanswered", () => {
    const answered = platformSurveyAnswered(platformSurveyShown(used, T0))
    expect(shouldAskPlatformSurvey(answered, T0 + 60 * DAY, null)).toBe(false)
    expect(shouldAskPlatformSurvey(answered, T0 + RULES.afterAnswerMs, null)).toBe(true)
    const ignored = platformSurveyShown(used, T0)
    expect(shouldAskPlatformSurvey(ignored, T0 + 29 * DAY, null)).toBe(false)
    expect(shouldAskPlatformSurvey(ignored, T0 + RULES.afterIgnoredMs, null)).toBe(true)
  })

  it("stops for good once it is left unanswered twice in a row, and an answer resets the count", () => {
    const twice = platformSurveyShown(platformSurveyShown(used, T0), T0 + 40 * DAY)
    expect(shouldAskPlatformSurvey(twice, T0 + 400 * DAY, null)).toBe(false)
    const once = platformSurveyAnswered(platformSurveyShown(platformSurveyShown(used, T0), T0 + 40 * DAY))
    expect(once.ignored).toBe(0)
  })

  it("keeps the end of a game quiet right after it", () => {
    const shown = platformSurveyShown(used, T0)
    expect(platformSurveyRecent(shown, T0 + DAY)).toBe(true)
    expect(platformSurveyRecent(shown, T0 + RULES.quietMs)).toBe(false)
    expect(platformSurveyRecent(EMPTY, T0)).toBe(false)
  })
})

describe("counting the use", () => {
  it("counts a day once", () => {
    const one = platformDayActive(EMPTY, T0)
    expect(platformDayActive(one, T0 + 60_000).days).toBe(1)
    expect(platformDayActive(one, T0 + DAY).days).toBe(2)
  })

  it("counts a table once", () => {
    const one = platformGameFinished(EMPTY, "AB3K9Z")
    expect(platformGameFinished(one, "AB3K9Z").games).toBe(1)
    expect(platformGameFinished(one, "XY7Q2W").games).toBe(2)
  })
})

describe("parsePlatformSurveyMemory", () => {
  it("reads what it wrote and forgets what is not one", () => {
    const memory = platformSurveyShown(platformGameFinished(platformDayActive(EMPTY, T0), "AB3K9Z"), T0)
    expect(parsePlatformSurveyMemory(JSON.stringify(memory))).toEqual(memory)
    expect(parsePlatformSurveyMemory("not json")).toEqual(EMPTY)
    expect(parsePlatformSurveyMemory(JSON.stringify({ games: -3, days: "x", asked: "soon" }))).toEqual(EMPTY)
  })
})
