import { describe, expect, it } from "vitest"
import { gameScores, happyOf, scoreOf, surveyScore, type SurveyAnswer, type SurveyAsked } from "./survey-scores"

const answer = (game: string | null, rating: number): SurveyAnswer => ({ survey: game ? "session-rating" : "platform", game, rating, comment: null, at: 0, table: null, who: null })
const answers = [answer("trio", 1), answer("hanabi", 3), answer("hanabi", 5), answer(null, 4)]
const asked: SurveyAsked[] = [
  { survey: "session-rating", game: "trio", asked: 30 },
  { survey: "session-rating", game: "hanabi", asked: 10 },
  { survey: "session-rating", game: "skyjo", asked: 12 },
  { survey: "platform", game: null, asked: 2 },
]

describe("the scores of the surveys", () => {
  it("count the marks and their mean", () => {
    const score = scoreOf([{ rating: 5 }, { rating: 4 }, { rating: 1 }, { rating: 0 }, { rating: 4.5 }], 20)
    expect(score).toEqual({ answers: 3, asked: 20, mean: 10 / 3, marks: [1, 0, 0, 1, 1] })
    expect(happyOf(score)).toBe(2)
  })
  it("have no mean without an answer, and were asked at least as often as answered", () => {
    expect(scoreOf([], 4).mean).toBeNull()
    expect(scoreOf([{ rating: 5 }], 0).asked).toBe(1)
  })
  it("keep the two surveys apart", () => {
    expect(surveyScore("session-rating", answers, asked)).toMatchObject({ answers: 3, asked: 52, mean: 3 })
    expect(surveyScore("platform", answers, asked)).toMatchObject({ answers: 1, asked: 2, mean: 4 })
  })
  it("list the games, the most answered first, those nobody rated included", () => {
    expect(gameScores(answers, asked).map((g) => [g.game, g.answers, g.mean])).toEqual([
      ["hanabi", 2, 4],
      ["trio", 1, 1],
      ["skyjo", 0, null],
    ])
    expect(gameScores(answers, asked)[0]!.list.map((a) => a.rating)).toEqual([3, 5])
  })
})
