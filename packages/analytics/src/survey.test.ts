import { describe, expect, it } from "vitest"
import { cleanComment, PLATFORM_SURVEY, SESSION_RATING, SURVEY_COMMENT_MAX, surveyCapture } from "./survey"

const context = { survey: "session-rating" as const, game: "courtisans", players: 4, ranked: false, member: true, first_time: true }

describe("surveyCapture", () => {
  it("names the survey and says the game on every event", () => {
    expect(surveyCapture("survey shown", context)).toEqual({ $survey_id: SESSION_RATING.id, ...context })
    expect(surveyCapture("survey dismissed", context)).toEqual({ $survey_id: SESSION_RATING.id, ...context })
  })

  it("sends the mark as text under its question, and ties the sends of one answer together", () => {
    const sent = surveyCapture("survey sent", { ...context, rating: 4, submission: "s-1", completed: false })
    expect(sent[`$survey_response_${SESSION_RATING.rating.id}`]).toBe("4")
    expect(sent[`$survey_response_${SESSION_RATING.comment.id}`]).toBeUndefined()
    expect(sent).toMatchObject({ $survey_submission_id: "s-1", $survey_completed: false, rating: 4 })
    expect(sent.$survey_questions).toHaveLength(2)
  })

  it("keeps a comment cleaned", () => {
    const sent = surveyCapture("survey sent", { ...context, rating: 5, comment: "  Join me at /game/skyjo/AB3-K9Z  ", submission: "s-2", completed: true })
    expect(sent[`$survey_response_${SESSION_RATING.comment.id}`]).not.toContain("AB3-K9Z")
  })
})

describe("surveyCapture of the platform's survey", () => {
  const platform = { survey: "platform" as const, locale: "fr", games: 4, active_days: 3, first_time: true }

  it("names its own survey and questions", () => {
    expect(surveyCapture("survey shown", platform)).toEqual({ $survey_id: PLATFORM_SURVEY.id, ...platform })
    const sent = surveyCapture("survey sent", { ...platform, rating: 2, comment: "More games please", submission: "s-3", completed: true })
    expect(sent.$survey_id).toBe(PLATFORM_SURVEY.id)
    expect(sent[`$survey_response_${PLATFORM_SURVEY.rating.id}`]).toBe("2")
    expect(sent[`$survey_response_${PLATFORM_SURVEY.comment.id}`]).toBe("More games please")
    expect(sent[`$survey_response_${SESSION_RATING.rating.id}`]).toBeUndefined()
    expect(sent).not.toHaveProperty("comment")
  })
})

describe("cleanComment", () => {
  it("hides a table's code however it is written, and keeps the words", () => {
    expect(cleanComment("Table 4XV-XA1 lagged")).toBe("Table :code lagged")
    expect(cleanComment("code 4XVXA1 please")).toBe("code :code please")
    expect(cleanComment("LOVELY GAMES")).toBe("LOVELY GAMES")
  })

  it("drops an empty comment and cuts a long one", () => {
    expect(cleanComment("   ")).toBeUndefined()
    expect(cleanComment(undefined)).toBeUndefined()
    expect(cleanComment("x".repeat(SURVEY_COMMENT_MAX + 50))).toHaveLength(SURVEY_COMMENT_MAX)
  })
})
