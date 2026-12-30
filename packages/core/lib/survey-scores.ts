import type { SurveyName } from "@pbgo/analytics"

/**
 * What the site's two surveys say (`@pbgo/analytics`: the rating of a game at its end, and how a member likes the platform), for the gamemaster's dashboard. An answer is one submission, whatever the number of times it was sent. Its
 * event names nobody: who gave it is the person PostHog knows, only when they accepted the cookies. Pure: the rows come from PostHog (`loadSurveys`).
 */

/** One answer: its mark, the comment when one was written, and when it was given (ms). `game` is null for the platform's survey. */
export type SurveyAnswer = { survey: SurveyName; game: string | null; rating: number; comment: string | null; at: number; table: AnswerTable | null; who: Voter | null }
/** Who answered: their name (`Alex#0042`, or the nickname of a guest) and, for a member, their account. Null for somebody who did not accept the cookies. */
export type Voter = { name: string; memberId: string | null }
/** The table a game was rated after: its players, whether it was ranked, and whether the one who answered has an account. */
export type AnswerTable = { players: number; ranked: boolean; member: boolean }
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

/** The games that were rated or asked about, each with its answers (`list`, in the order given): the ones with the most answers first, then the most asked. */
export function gameScores(answers: readonly SurveyAnswer[], asked: readonly SurveyAsked[]): (Score & { game: string; list: SurveyAnswer[] })[] {
  const of = <T extends { survey: SurveyName; game: string | null }>(rows: readonly T[], game: string) => rows.filter((r) => r.survey === "session-rating" && r.game === game)
  const games = new Set([...answers, ...asked].flatMap((r) => (r.survey === "session-rating" && r.game ? [r.game] : [])))
  return [...games]
    .map((game) => {
      const list = of(answers, game)
      return { game, list, ...scoreOf(list, of(asked, game).reduce((n, a) => n + a.asked, 0)) }
    })
    .sort((a, b) => b.answers - a.answers || b.asked - a.asked || a.game.localeCompare(b.game))
}
