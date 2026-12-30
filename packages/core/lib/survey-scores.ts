import type { SurveyName } from "@pbgo/analytics"

/**
 * What the site's two surveys say (`@pbgo/analytics`: the rating of a game at its end, and how a member likes the platform), for the gamemaster's dashboard. An answer is one submission, whatever the number of times it was sent, and it
 * names nobody. Pure: the rows come from PostHog (`loadSurveys`).
 */

/** One answer: its mark, the comment when one was written, and when it was given (ms). `game` is null for the platform's survey. */
export type SurveyAnswer = { survey: SurveyName; game: string | null; rating: number; comment: string | null; at: number }
/** How many times a survey came up, for each game. */
export type SurveyAsked = { survey: SurveyName; game: string | null; asked: number }

export type Score = {
  answers: number
  asked: number
  /** The mean mark, null with no answer */
  mean: number | null
  /** How many gave each mark, from 1 to 5 */
  marks: [number, number, number, number, number]
}

/** Fewer answers than this say little: the dashboard writes their mean in grey. */
export const FEW_ANSWERS = 5

export function scoreOf(answers: readonly Pick<SurveyAnswer, "rating">[], asked: number): Score {
  const marks: Score["marks"] = [0, 0, 0, 0, 0]
  let count = 0
  let sum = 0
  for (const { rating } of answers) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) continue
    marks[rating - 1]!++
    count++
    sum += rating
  }
  // The question that led to an answer can be missing (blocked, or before the window): it was asked all the same
  return { answers: count, asked: Math.max(asked, count), mean: count ? sum / count : null, marks }
}

/** The people who gave a 4 or a 5. */
export const happyOf = (score: Score) => score.marks[3] + score.marks[4]

/** One survey, all its games together. */
export const surveyScore = (survey: SurveyName, answers: readonly SurveyAnswer[], asked: readonly SurveyAsked[]): Score =>
  scoreOf(
    answers.filter((a) => a.survey === survey),
    asked.filter((a) => a.survey === survey).reduce((n, a) => n + a.asked, 0),
  )

/** The games that were rated or asked about: the ones with the most answers first, then the most asked. */
export function gameScores(answers: readonly SurveyAnswer[], asked: readonly SurveyAsked[]): (Score & { game: string })[] {
  const of = <T extends { survey: SurveyName; game: string | null }>(rows: readonly T[], game: string) => rows.filter((r) => r.survey === "session-rating" && r.game === game)
  const games = new Set([...answers, ...asked].flatMap((r) => (r.survey === "session-rating" && r.game ? [r.game] : [])))
  return [...games]
    .map((game) => ({ game, ...scoreOf(of(answers, game), of(asked, game).reduce((n, a) => n + a.asked, 0)) }))
    .sort((a, b) => b.answers - a.answers || b.asked - a.asked || a.game.localeCompare(b.game))
}
