import { outcomesOf, type PlayerResult, type Results } from "@pbgo/engine-kit"
import type { CoreView } from "./binding"
import type { PublicGame } from "./game-types"
import { EASE_STANDARD, fade, travel, type Motion } from "./motion-preference"
import { DEFAULT_SKIN, fill } from "./skin"
import { ENGLISH_WORDS, nameList, ordinalIn, type Words } from "./words"

/**
 * What the end screen (`components/game/game-over.tsx`) reads from the results, apart from the DOM: how the game ended for the visitor, who comes where and how a score is written. Pure, so the screen and the specimens of the
 * design docs agree.
 */

/**
 * How the end is told: a victory, or the defeat of a table that lost together (`coop: "lost"` in the results), which has nobody to crown and nothing to celebrate.
 * A game where the players play against each other always names a winner, so it never ends in a defeat.
 */
export function endingOf(results: Results): "victory" | "defeat" {
  return results.coop === "lost" ? "defeat" : "victory"
}

/** A player of the finished game as the end screen shows them: the result, the name and the seat */
export type GameOverEntry = {
  result: PlayerResult
  nickname: string
  /** The seat colour */
  color: string
  /** The account's picture (PLT-13); absent: the avatar is generated */
  imageUrl?: string | null
}

/** The players of a finished game from the first place to the last: a tie keeps the seat order. */
export const rankedResults = (results: Results): PlayerResult[] => [...results.players].sort((a, b) => a.rank - b.rank)

/** A step of the podium: the players who share a rank, so a tie, the members of a team, or the whole table of a game that is played together. */
export type Place = { rank: number; results: PlayerResult[] }

/**
 * The places of a finished game from the first to the last. Players who share a rank share a place: that is how a tie is told, how a game with teams tells which team each player was on (the members of a team have the rank of their team) and how a game
 * that is played together tells that the table won or lost as one (everybody is first). The place keeps the rank, so that the step after a tie for the first place is the third, as it was written.
 */
export function placesOf(results: Results): Place[] {
  const places: Place[] = []
  for (const result of rankedResults(results)) {
    const last = places.at(-1)
    if (last && last.rank === result.rank) last.results.push(result)
    else places.push({ rank: result.rank, results: [result] })
  }
  return places
}

/** A place in words: "1st", "2nd", "3rd", "4th", "11th", "22nd". */
export const ordinal = (n: number): string => ordinalIn(n, "en")

/** Whether the game counts points: some player has a score or a line of detail. A game won by an event, with nothing to add up, has none to show. */
export const scoredOf = (results: Results): boolean => results.players.some((player) => player.total !== 0 || player.detail.length > 0)

/**
 * Whether the game ends with a side that won and a side that lost and nothing to tell the losers apart: it counts no points, and everybody who did not win shares one place. The members of a team that lost are so (TimeBomb, a game of secret teams won by
 * an event), and so is every player but the winner of a game won by an event with no ranking of the others. A place would tell such a player nothing ("4th place" to a member of a team of two that lost): they lost.
 */
export function twoSided(results: Results): boolean {
  if (scoredOf(results)) return false
  const losers = results.players.filter((player) => !results.winners.includes(player.playerId))
  return losers.length > 0 && new Set(losers.map((player) => player.rank)).size === 1
}

/** A place of the end screen with what the game calls it besides the names of its players: the team of a game played in teams. A game that names no place gives none */
export type LabelledPlace = Place & { label?: string }

/**
 * The places of a finished game, each with the name the game gives it (`labelOf`: a team's name, for a game played in teams), or none. When every place has a name the places are teams, and they are counted as teams: behind a team of two that won, the next
 * team is second, not third as its players are.
 */
export function labelledPlacesOf(results: Results, labelOf?: (place: Place) => string | undefined): LabelledPlace[] {
  const places = placesOf(results).map((place): LabelledPlace => {
    const label = labelOf?.(place)
    return label ? { ...place, label } : place
  })
  return places.every((place) => place.label) ? places.map((place, index) => ({ ...place, rank: index + 1 })) : places
}

/** How the game ended for the visitor, for the head of the end screen. */
export type Summary = {
  /** What the screen says first: "You won", "Draw", "2nd place" (at a table of more than two, "You lost" at one of two), "Victory" or "Defeat" for a table that plays together. */
  title: string
  /** Won, lost or drawn, for the mark that goes with the title. */
  outcome: "win" | "loss" | "draw"
  /** Where they came, null for a table that plays together (everybody is first). */
  place: number | null
  /** How many played. */
  of: number
  /** Their score, null for a game that does not count points. */
  points: number | null
}

/** How the game ended for `playerId`, in `words` (default English); `labelOf`, which names the teams (`labelledPlacesOf`), makes the place the one of their team, and a side beaten by the only other one lost. A visitor the results do not name (they are not one of the players) is told only that it is over. */
export function summaryOf(results: Results, playerId: string | null, words: Words = ENGLISH_WORDS, labelOf?: (place: Place) => string | undefined): Summary {
  const { t } = words
  const of = results.players.length
  const mine = results.players.find((player) => player.playerId === playerId)
  if (!mine) return { title: t("gameOver"), outcome: "draw", place: null, of, points: null }
  const points = scoredOf(results) ? mine.total : null
  const outcome = outcomesOf(results).find((entry) => entry.playerId === mine.playerId)?.outcome
  switch (outcome) {
    case "coop_win":
      return { title: t("victoryTitle"), outcome: "win", place: null, of, points }
    case "coop_loss":
      return { title: t("defeatTitle"), outcome: "loss", place: null, of, points }
    case "win":
      return { title: t("youWon"), outcome: "win", place: mine.rank, of, points }
    case "draw":
      return { title: t("drawTitle"), outcome: "draw", place: mine.rank, of, points }
    default: {
      const places = labelledPlacesOf(results, labelOf)
      const teams = places.every((each) => each.label)
      const place = places.find((each) => each.results.some((result) => result.playerId === mine.playerId))?.rank ?? mine.rank
      const sides = teams ? places.length : of
      // a place at a table of more than two, but for a game whose losers all lost together, with no points to rank them (a team): they lost
      return { title: sides > 2 && !twoSided(results) ? t("placeTitle", { place: ordinalIn(place, words.language) }) : t("youLost"), outcome: "loss", place, of, points }
    }
  }
}


const defaultPointsText = (points: number) => fill(DEFAULT_SKIN.texts[pointsKey(points)], { points })

/**
 * What a board announces when the game is over, and with which kind of announcement (`kind`: `"victory"`, or `"defeat"` for a table that lost together, `endingOf`).
 * A victory: the first of `phrases`, one short line that leads into the winner (the boards pass the game's `winnerTitle`, "Winner"). Template `{pseudo}` / `{points}`: the announcement keeps what comes
 * before `{pseudo}`, the names and points go in the subtitle. A defeat: `defeatText` (the skin's `defeatTitle`) and the table's points, with nobody to show. A game that counts no points (`scoredOf`) writes none: the names alone, and nothing under a defeat.
 * `pointsText` writes the points in that subtitle: pass `(points) => t(pointsKey(points), { points })` for the visitor's language (default: English).
 * `winners`: their player ids, in ranking order (for the medallions of the victory announcement, `seatsOf`).
 */
export function winnerAnnouncement(
  game: PublicGame,
  view: CoreView,
  phrases: string[] = DEFAULT_SKIN.victoryPhrases,
  pointsText = defaultPointsText,
  defeatText = DEFAULT_SKIN.texts.defeatTitle,
): { phrase: string; detail: string; winners: string[]; kind: "victory" | "defeat" } {
  const results = view.results
  if (!results) return { phrase: "", detail: "", winners: [], kind: "victory" }
  const scored = scoredOf(results)
  if (endingOf(results) === "defeat") return { phrase: defeatText, detail: scored ? pointsText(results.players[0]?.total ?? 0) : "", winners: [], kind: "defeat" }
  const winners = results.players.filter((j) => results.winners.includes(j.playerId))
  // One line, always the same (the owner, 2026-12-14: no sentence drawn at random): the boards pass the game's short `winnerTitle`
  const template = phrases[0] ?? ""
  const phrase = template.split("{pseudo}")[0]!.replace("{points}", String(winners[0]?.total ?? 0)).replace(/[\s:,–-]+$/, "").trim()
  const names = winners.map((v) => game.players.find((j) => j.id === v.playerId)?.nickname).join(" & ")
  // en spaces: the letterings of the games pull a plain space onto the digit that follows it, and the dot would touch the score
  return { phrase, detail: scored ? `${names}\u2002·\u2002${pointsText(winners[0]?.total ?? 0)}` : names, winners: winners.map((v) => v.playerId), kind: "victory" }
}

/** A place of the end screen as far as its words go: who stands on it and what the game calls it. */
type NamedPlace = { entries: readonly { nickname: string; result: PlayerResult }[]; label?: string }

/**
 * The line under the title of the end screen: who won, since the title says only how it ended for the visitor. "Ana wins with 9 pts", "Ana and Ben win", "Red team wins" (the name a game gives a place); for the visitor who won alone, where that puts
 * them, "First of 4 with 9 pts"; the score alone for a table that plays together, won or lost ("25 pts"); nothing for a draw between everybody and for a table of two with no points, where the title has said who won.
 */
export function resultLine(summary: Summary, places: readonly NamedPlace[], winners: readonly string[], meId: string | null, words: Words = ENGLISH_WORDS): string | null {
  const { t } = words
  if (summary.place === null) return summary.points !== null ? scoreText(summary.points, words) : null
  const first = places[0]
  if (!first || winners.length === 0) return null
  const score = summary.points !== null && first.entries[0] ? scoreText(first.entries[0].result.total, words) : null
  const withScore = (line: string) => (score ? t("withScore", { line, score }) : line)
  if (first.label) return withScore(t("winsOne", { names: first.label }))
  const won = first.entries.filter((entry) => winners.includes(entry.result.playerId))
  if (won.length === 1 && won[0]!.result.playerId === meId) return summary.of > 2 ? withScore(t("firstOf", { count: summary.of })) : score
  if (won.length === 0 || won.length === summary.of) return null
  if (summary.of === 2 && !score) return null
  return withScore(winsSentence(won.map((entry) => entry.result.playerId === meId), won.map((entry) => entry.nickname), "present", words))
}

/** "Ann wins", "Ann and Bob win", "You win", "You and Bob win", or in the past "Ann won": the verb agrees with the winners, the visitor among them is "You". `mine` says, name by name, which is the visitor. */
function winsSentence(mine: readonly boolean[], names: readonly string[], tense: "present" | "past", words: Words): string {
  const { t } = words
  const you = mine.some(Boolean)
  const list = nameList(names.map((name, index) => (mine[index] ? t("youName") : name)), words)
  if (you && names.length === 1) return tense === "past" ? t("youWon") : t("youWin")
  if (you) return t(tense === "past" ? "wonWithYou" : "winsWithYou", { names: list })
  if (names.length === 1) return t(tense === "past" ? "wonOne" : "winsOne", { names: list })
  return t(tense === "past" ? "wonMany" : "winsMany", { names: list })
}

/**
 * Who won, for the head of the views of the end screen that are not the result (the scores, the history), which tell the winner again in their own words: "Ann wins", "You and Bob win", "Red team wins" (`tense: "present"`), or "Ann won" (`"past"`, the
 * history, told once the game is played). A table that plays together "won together" or "lost together"; nobody won (a draw between everybody): "Draw".
 */
export function winnersLine(places: readonly NamedPlace[], winners: readonly string[], meId: string | null, tense: "present" | "past", together?: "won" | "lost", words: Words = ENGLISH_WORDS): string {
  const { t } = words
  if (together) return together === "won" ? t("wonTogether") : t("lostTogether")
  const won = places.filter((place) => place.entries.some((entry) => winners.includes(entry.result.playerId)))
  if (won.length === 0) return t("drawTitle")
  const named = won.flatMap((place) =>
    place.label
      ? [{ name: place.label, mine: false }]
      : place.entries.filter((entry) => winners.includes(entry.result.playerId)).map((entry) => ({ name: entry.nickname, mine: entry.result.playerId === meId })),
  )
  return winsSentence(named.map((entry) => entry.mine), named.map((entry) => entry.name), tense, words)
}

/** How far the winners stand from the best of the others, in points, for a game that counts them: the score of the first place against the next one's, whichever way the game counts. Null with no other place or no winner. */
export function winningMargin(places: readonly NamedPlace[], winners: readonly string[]): number | null {
  const first = places.findIndex((place) => place.entries.some((entry) => winners.includes(entry.result.playerId)))
  const best = places[first]?.entries[0]
  const next = places.find((place, index) => index !== first && !place.entries.some((entry) => winners.includes(entry.result.playerId)))?.entries[0]
  if (!best || !next) return null
  return Math.abs(best.result.total - next.result.total)
}

/** The text that writes a number of points: one point has its own ("1 pt", "9 pts"). `t(pointsKey(points), { points })` */
export const pointsKey = (points: number): "pointShort" | "pointsShort" => (Math.abs(points) === 1 ? "pointShort" : "pointsShort")

/** A score as the end screen writes it: "1 pt", "9 pts", "-3 pts". */
export const scoreText = (points: number, words: Words = ENGLISH_WORDS): string => words.t(pointsKey(points), { points })

/** A player's points with a "+" in front of a gain: "+10 pts", "0 pts", "-3 pts". `format` writes the points in the visitor's language. */
export const pointsLine = (points: number, format: (points: number) => string) => `${points > 0 ? "+" : ""}${format(points)}`

/** A number with its "+" when it is a gain, for the score chips: "+3", "0", "-2" */
export const signed = (n: number) => pointsLine(n, String)

/**
 * How the rewards (the rank points and the experience) come in under the title once the game is written down: the row opens and fades in, so the card grows without a jump; with reduced motion it only fades. They are known a moment after the card
 * is on the screen, which is why they are animated in rather than reserved.
 */
export function rewardsMotion(motion: Motion) {
  const closed = { opacity: 0, height: 0 }
  return { initial: closed, animate: { opacity: 1, height: "auto" }, exit: closed, transition: { duration: fade(motion, 0.35), ease: EASE_STANDARD } }
}

/**
 * How the end screen comes in and goes out as a whole: a spring that settles with lively motion, a short slide with calm motion, a
 * fade of 150 ms at most with reduced motion (no slide, no scale).
 */
export function sectionMotion(motion: Motion) {
  const lively = motion === "lively"
  const away = { opacity: 0, y: travel(motion, lively ? 24 : 12), scale: lively ? 0.97 : 1 }
  return {
    initial: away,
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: away,
    transition: lively ? ({ type: "spring", stiffness: 200, damping: 24 } as const) : { duration: fade(motion, 0.3), ease: EASE_STANDARD },
  }
}
