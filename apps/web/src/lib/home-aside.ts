import type { GameTournament } from "./game-activity"
import type { TableGame } from "./table-games"

// What the right column of the signed-in home says (`HomeAside`): what's new (the latest article of the platform) and, under it, the open tables and the open tournaments, two pages of one block. No tournament is recorded yet (`getTournaments` lists none), so a
// member's column says so with an empty state, and the demo account of development has a made-up article, made-up tables and made-up tournaments, so that the column can be looked at with something in it. No React and nothing of the server in this file,
// so that it is tested as it is.

/** The latest article, as the card of the home says it: its title, its summary, the day it came out (`YYYY-MM-DD`), its cover when it has one, and where it opens. */
export type HomeArticle = { id: string; title: string; summary: string; date: string; picture?: string; href: string }

/** How many of the latest news the sheet of a phone's home lists (`PhoneNewsButton`). */
export const PHONE_NEWS = 3

/** A game, as a row of the open tournaments says it: its slug, its name and the picture of its tile (`gameThumb`). */
export type AsideGame = { slug: string; name: string; picture?: string; logo?: string }

/** An open tournament with the game it is played on. */
export type HomeTournament = GameTournament & { game: AsideGame }

/**
 * An open table, as a row of the block under what's new says it: its game, who opened it, how it counts, who sits at it (their name and picture) of how many seats, and whether the member can sit down at it (`joinable`: a lobby with a seat free that asks nothing they do not meet).
 * `id` is `<slug>:<code>`, the same wherever the table is listed.
 */
export type HomeTable = { id: string; code: string; game: AsideGame; /** The games of the table, `game` first: several when a search of several games opened it. */ games: readonly TableGame[]; host: string; mode: "normal" | "ranked"; seated: readonly { name: string; avatarUrl?: string | null }[]; seats: number; pace: string; expansions: readonly string[]; joinable: boolean }

/** The most rows a list of the block under what's new shows, the open tables on its first page and the open tournaments on its second: a column that is tall enough shows this many, one that is not shows fewer (`perPageFor`), never fewer than one. The rest is the page of its tab. */
export const ROWS_MAX = 4

/** How many open tournaments the home reads, the ones that start first: as many as a page of the block shows at the most. */
export const HOME_TOURNAMENTS = ROWS_MAX

/** How many open tables the home reads, the newest first: as many as a page of the block shows at the most. */
export const HOME_TABLES = ROWS_MAX

/** The space between two rows of a page, in pixels, as the page draws it (`gap-3`). */
export const ROW_GAP = 12

/** What the dots under the rows take of the height, in pixels: their row (`h-5`) and the space above it (`gap-2`). The rows of a page are what is left of the height. The block always has its two pages, so always its dots. */
export const PAGER_DOTS_ROOM = 28

/**
 * How far, in pixels, a measure of the column may be off from the last one of the same column (the layout counts in sixty-fourths of a pixel): an answer is only changed when the room is clearly more or less than the one it was made for (`settle`), so that a window whose
 * height falls on a threshold does not make the rows come and go at every measure. A measure rounded to a whole pixel, which is off by up to one, is not good enough: the column reads exact sizes.
 */
export const FIT_MARGIN = 0.25

/**
 * The whole number that a `room` (a count of rows or of lines, with a rest) comes to, kept at `previous` as long as the room is not clearly more or less than it: more by a `margin` over the next whole number, or less by a `margin` under it. With no `previous` it is the
 * whole part. A growth is not undone by another measure of the same room that is lower by at most twice the margin (nor a shrinking by one that is higher), which is what keeps an answer that moves its own measure from going back and forth.
 */
export function settle(previous: number | undefined, room: number, margin: number): number {
  const whole = Math.floor(room)
  if (previous === undefined) return whole
  if (room >= previous + 1 + margin) return Math.floor(room - margin)
  if (room < previous - margin) return whole
  return previous
}

/**
 * How many rows a page of the block holds: as many as fit in `available` pixels of height, rows of `rowHeight` with `gap` between them, between one and `ROWS_MAX`, kept at `previous` (the answer of the last measure) while the room does not clearly
 * say otherwise. Where nothing is known yet (a column that is not laid out, a row that is not drawn) it is the most.
 */
export function perPageFor(available: number, rowHeight: number, gap: number = ROW_GAP, previous?: number): number {
  if (!(available > 0) || !(rowHeight > 0)) return ROWS_MAX
  const step = rowHeight + gap
  return Math.max(1, Math.min(ROWS_MAX, settle(previous, (available + gap) / step, FIT_MARGIN / step)))
}

/** How many lines of its summary the article of what's new shows, whatever room the column has: the rest of the summary is the article's page. */
export const ARTICLE_LINES = 3

/**
 * What the column measured, in pixels: `area` is the height of the block under the article, where the open tables and the open tournaments are (what is left of the column under the article, which takes the same height whatever the rows are), and `rowHeight` the tallest row of
 * the two lists, so that a page of rows that are not all as tall as the first is never cut.
 */
export type AsideMeasure = { area: number; rowHeight: number }

/**
 * How many rows each page of the block under the article shows: as many as fit its height under the dots, up to `ROWS_MAX`, kept at `previous` (the answer of the last measure) unless the room clearly says otherwise. Where nothing is known yet (a column that is not laid out,
 * no row drawn) it is the most.
 */
export function fitAside({ area, rowHeight }: AsideMeasure, previous?: number): number {
  return perPageFor(area - PAGER_DOTS_ROOM, rowHeight, ROW_GAP, previous)
}

/** The tournaments that are open for sign-ups, among the tournaments of each game, the ones that start first, each with its game. */
export function openTournaments(lists: readonly { game: AsideGame; tournaments: readonly GameTournament[] }[]): HomeTournament[] {
  return lists
    .flatMap(({ game, tournaments }) => tournaments.filter((tournament) => tournament.status === "upcoming").map((tournament) => ({ ...tournament, game })))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id))
    .slice(0, HOME_TOURNAMENTS)
}

/** The article that the demo account of development shows in what's new: made up, and leading to a page that exists. */
export const DEMO_ARTICLE: HomeArticle = {
  id: "demo-article",
  title: "How a search finds your table",
  summary:
    "Normal and Ranked look for a table among players you do not know. Here is what each one asks of a table, and what your rank changes. A search sits you at the fullest public table of each game you picked that fits your speed, your expansions, your rank and your language, or opens one when there is none. The first table to fill begins by itself and takes you to its board. A ranked search always plays at the usual speed.",
  date: "2026-11-12",
  href: "/changelog",
}

const DAY_MS = 24 * 60 * 60 * 1000

const PLANS = [
  { suffix: "Open", days: 3, hour: 19, places: 32, registered: 21 },
  { suffix: "Weekend Cup", days: 6, hour: 14, places: 16, registered: 16 },
  { suffix: "League, round 1", days: 9, hour: 18, places: 64, registered: 38 },
  { suffix: "Rookie Night", days: 12, hour: 20, places: 24, registered: 9 },
]

/** What the demo account of development shows as open tournaments: as many as a page shows at the most, one after the other on the games it has in turn, in the days to come, the second one full. None when it has no game. */
export function demoTournaments(games: readonly AsideGame[], now: Date): HomeTournament[] {
  if (games.length === 0) return []
  const at = (days: number, hour: number) => {
    const day = new Date(now.getTime() + days * DAY_MS)
    return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour)).toISOString()
  }
  return PLANS.map((plan, index) => {
    const game = games[index % games.length]!
    return { id: `demo-${game.slug}-${index}`, name: `${game.name} ${plan.suffix}`, status: "upcoming", startsAt: at(plan.days, plan.hour), places: plan.places, registered: plan.registered, game }
  })
}
