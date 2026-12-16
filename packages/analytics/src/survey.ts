import { CODE_PLACEHOLDER, scrubText } from "./scrub"

/**
 * The site's surveys, answered in its own windows and kept by PostHog Surveys: each one is an "API" survey of the project (PostHog draws nothing, the site does), whose results page reads the three events below by the survey's id. The ids are
 * PostHog's: a survey made again there has new ones, which go here.
 */

/** The rating of a game, asked in the corner of the end of a game now and then (`@pbgo/core`'s `SessionRating`): a mark from 1 to 5, then a word if the player wants to write one. PostHog survey "End of game: session rating". */
export const SESSION_RATING = {
  id: "01a27b1e-0a56-0000-43d8-de5c7eb77891",
  rating: { id: "18f1d3a8-af6e-4d18-a5bc-cb030f2dc5de", question: "How much did you enjoy this game?" },
  comment: { id: "ce5b51d0-693b-4506-a83c-c1febc9b0b5a", question: "Anything to tell us?" },
} as const

/** The satisfaction of a member with the platform itself, asked now and then in the corner of the hub (the web app's `PlatformSurvey`): five faces, from 1 (not at all) to 5 (love it), then a word if they want to write one. A CSAT: read as the share of
 * 4 and 5. PostHog survey "Platform: member satisfaction (CSAT)". */
export const PLATFORM_SURVEY = {
  id: "01a27ed9-95fb-0000-e50a-66721ebdc76f",
  rating: { id: "b0084c04-4ed1-421f-9358-9ea907c32df4", question: "How do you like Play Board Games Online so far?" },
  comment: { id: "e6bdae6a-926d-4655-a9df-180fab8412da", question: "What would make it better?" },
} as const

/** The surveys of the site, by the name its events carry as `survey`. */
export const SURVEYS = { "session-rating": SESSION_RATING, platform: PLATFORM_SURVEY } as const
export type SurveyName = keyof typeof SURVEYS

/** The longest comment kept: a few lines, not a letter. */
export const SURVEY_COMMENT_MAX = 500

/** What every event of the rating says of the game it was asked after: never a name, a table code or an id. */
export type SessionRatingContext = {
  survey: "session-rating"
  game: string
  /** Players at the table, the viewer included. */
  players: number
  /** The table counted for the rank. */
  ranked: boolean
  /** The viewer has an account (false: a guest). */
  member: boolean
  /** The first time this device is asked about this game. */
  first_time: boolean
}

/** What every event of the platform's survey says of the member it was asked of: how much they used the site on this device, never who they are. */
export type PlatformSurveyContext = {
  survey: "platform"
  /** The language of the words the question was asked in. */
  locale: string
  /** Games this device finished at a seat (a spectator's do not count). */
  games: number
  /** Different days this device opened the hub signed in. */
  active_days: number
  /** The first time this device is asked. */
  first_time: boolean
}

export type SurveyContext = SessionRatingContext | PlatformSurveyContext

/** A mark, from 1 to 5, on either survey. */
export type SurveyMark = 1 | 2 | 3 | 4 | 5

export type SurveyEvents = {
  /** The question came up. */
  "survey shown": SurveyContext
  /** It was closed before a mark was given. */
  "survey dismissed": SurveyContext
  /**
   * A mark (1 to 5), and the comment when one was written. `submission` ties the sends of one answer together: the mark goes as soon as it is pressed (`completed: false`), the answer once more when it is sent or closed (`completed: true`),
   * and PostHog counts the two as one response.
   */
  "survey sent": SurveyContext & { rating: SurveyMark; comment?: string; submission: string; completed: boolean }
}

/** A table's code written alone in a sentence, as the screen shows it (`4XV-XA1`) or as typed (`4XVXA1`, with a digit, so a word in capitals stays): what lets someone sit at a table. */
const LOOSE_CODE = /(^|[^A-Za-z0-9])(?:[A-Za-z0-9]{3}-[A-Za-z0-9]{3}|(?=[A-Z]*[0-9])[A-Z0-9]{6})(?![A-Za-z0-9])/g

/** A comment as it is kept: trimmed, cut at `SURVEY_COMMENT_MAX`, a table code or a profile's handle in it replaced by a placeholder (`scrubText`, and a code written alone), and nothing when nothing is left. */
export function cleanComment(text: string | undefined): string | undefined {
  const trimmed = (text ?? "").trim().slice(0, SURVEY_COMMENT_MAX).trim()
  return trimmed === "" ? undefined : scrubText(trimmed).replace(LOOSE_CODE, `$1${CODE_PLACEHOLDER}`)
}

/** The properties PostHog Surveys reads for an event of `SurveyEvents` (`$survey_id`, `$survey_response_<question id>` with the mark as text, `$survey_submission_id`, `$survey_completed`, `$survey_questions`), with the context of the survey beside them. */
export function surveyCapture<E extends keyof SurveyEvents>(event: E, properties: SurveyEvents[E]): Record<string, unknown> {
  const { rating, comment: written, submission, completed, ...context } = properties as SurveyEvents["survey sent"]
  const survey = SURVEYS[context.survey]
  const base = { $survey_id: survey.id, ...context }
  if (event !== "survey sent") return base
  const comment = cleanComment(written)
  return {
    ...base,
    $survey_questions: [
      { id: survey.rating.id, question: survey.rating.question },
      { id: survey.comment.id, question: survey.comment.question },
    ],
    [`$survey_response_${survey.rating.id}`]: String(rating),
    ...(comment ? { [`$survey_response_${survey.comment.id}`]: comment } : {}),
    $survey_submission_id: submission,
    $survey_completed: completed,
    rating,
  }
}
