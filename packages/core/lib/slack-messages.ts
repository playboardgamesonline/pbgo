// What the platform tells its owner in Slack: a new member, a game that begins. Pure: the texts only, sent by `server/slack.ts` (docs/gamemaster.md, "Slack"). English, like the rest of the gamemaster.

/** The text of a message, in Slack's mrkdwn. */
export type SlackMessage = { text: string }

/** A text as Slack prints it: `&`, `<` and `>` escaped, so that a name chosen by a member is never read as a link or a mention (`<!channel>`), and on one line. */
export const slackText = (value: string): string => value.replace(/\s+/g, " ").trim().replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

/** A link, its words escaped; a `|` or a `>` in the address would end it. */
const link = (url: string, words: string) => `<${url.replaceAll("|", "%7C").replaceAll(">", "%3E")}|${slackText(words)}>`

export type SignupNotice = {
  /** The name of the account; null when it is only the start of an e-mail address, which the member replaces on their first page. */
  name: string | null
  email: string | null
  /** How they came in: "Google", "E-mail"… */
  method: string
  /** The page they were on or going to, with no table code, handle or query; null when they went to the login by itself. */
  page: string | null
  language: string | null
  country: string | null
  /** The list of the members in the gamemaster. */
  playersUrl: string
}

/** A new member. What they did not give is left out, but for the e-mail address, whose absence is said. */
export function signupMessage(notice: SignupNotice): SlackMessage {
  const lines = [
    `:wave: *New member${notice.name ? `: ${slackText(notice.name)}` : ""}*`,
    `E-mail: ${notice.email ? slackText(notice.email) : `none (${slackText(notice.method)})`}`,
    `Signed up with: ${slackText(notice.method)}`,
    `From the page: ${notice.page ? slackText(notice.page) : "the login itself"}`,
    ...(notice.language ? [`Language: ${slackText(notice.language)}`] : []),
    ...(notice.country ? [`Country: ${slackText(notice.country)}`] : []),
    link(notice.playersUrl, "See the players"),
  ]
  return { text: lines.join("\n") }
}

export type GameNotice = {
  game: string
  players: number
  /** How many of the players have an account. */
  members: number
  ranked: boolean
  visibility: "public" | "private"
  /** The same table playing again. */
  rematch: boolean
  /** The board seen by the gamemaster, who signs in to open it. */
  watchUrl: string
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** A game that begins. It names no player: the link shows them to the gamemaster. */
export function gameMessage(notice: GameNotice): SlackMessage {
  const guests = Math.max(0, notice.players - notice.members)
  const who = [...(notice.members > 0 ? [count(notice.members, "member", "members")] : []), ...(guests > 0 ? [count(guests, "guest", "guests")] : [])].join(", ")
  const how = [notice.ranked ? "Ranked" : "Normal", notice.visibility === "public" ? "public table" : "private table"].join(", ")
  return { text: [`:game_die: *${slackText(notice.game)}*: ${notice.rematch ? "rematch" : "game started"}`, `${count(notice.players, "player", "players")} (${who})`, how, link(notice.watchUrl, "Watch the game")].join("\n") }
}
