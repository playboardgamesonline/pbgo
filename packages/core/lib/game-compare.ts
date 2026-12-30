import type { ResultIn, Overview } from "./gamemaster-analytics"
import { change } from "./gamemaster-analytics"
import { parisDay, percent } from "./gamemaster-stats"
import { FINISH_WITHIN_S, type RunFinish, type RunStart } from "./table-runs"

/**
 * What tells the games apart on the dashboard of the gamemaster (`/gamemaster`, "Compare the games"): how many people play each one,
 * whether they play it again, whether they come back to it another day, how many games are left before their end and how many searches
 * find a table; then the recap of the last day and the sentence at the head of the page. Pure (no I/O) for the tests.
 */

/** Who a seat is: a member by their account, a guest by their nickname (the results keep nothing else of a guest), so two guests of one name are one person and a guest who changes name is two. */
export const playerKey = (userId: string | null, name: string | null): string | null => userId ?? (name?.trim() ? `guest:${name.trim().toLowerCase()}` : null)

/** What people do in a game: `searches` of people who pressed Play for it, `matched` of those that sat at a table of it. */
export type SearchOf = { searches: number; matched: number }

export type GameCompare = {
  game: string
  /** Games played to their end */
  games: number
  /** Different people who played one */
  players: number
  /** Percent of the players who finished it twice or more, the same evening or not */
  replay: number | null
  /** Percent of the players who finished it on two different days (Paris) */
  comeBack: number | null
  /** Tables that began, and percent of those that ended one way or the other that were left before the end; a rematch is not counted */
  began: number
  left: number | null
  /** The tables behind that share: those that ended one way or the other, and those of them that were left */
  endedTables: number
  leftTables: number
  searches: number
  /** Percent of the searches for it that found a table of it */
  found: number | null
}

/** A game that began this recently and has no end yet may still be played: it counts in neither. */
const MAYBE_PLAYING_S = 2 * 3600

const playersOf = (results: readonly ResultIn[], from: number, to: number) => {
  const by = new Map<string, { games: number; people: Map<string, { games: number; days: Set<string> }> }>()
  for (const r of results) {
    const t = Date.parse(r.finishedAt)
    if (r.endReason !== "finished" || t <= from || t > to) continue
    const g = by.get(r.game) ?? { games: 0, people: new Map() }
    by.set(r.game, g)
    g.games++
    for (const who of new Set(r.who ?? r.seats)) {
      if (who === null) continue
      const p = g.people.get(who) ?? { games: 0, days: new Set<string>() }
      g.people.set(who, p)
      p.games++
      p.days.add(parisDay(t))
    }
  }
  return by
}

/** For each game, the tables that began in `[from, to]` (ms), and how many of them were left before the end. */
export function leftOf(starts: readonly RunStart[], finishes: readonly RunFinish[], from: number, to: number): Map<string, { began: number; finished: number; left: number }> {
  const by = new Map<string, { began: number; finished: number; left: number }>()
  const now = to / 1000
  for (const s of starts) {
    if (s.at * 1000 <= from || s.at > now) continue
    const g = by.get(s.game) ?? { began: 0, finished: 0, left: 0 }
    by.set(s.game, g)
    g.began++
    // The group began the game again: what ended after that is the other table
    const next = Math.min(...starts.filter((o) => o.game === s.game && o.group === s.group && o.at > s.at).map((o) => o.at))
    const ended = finishes.some((f) => f.game === s.game && f.group === s.group && f.at >= s.at && f.at <= Math.min(next, s.at + FINISH_WITHIN_S))
    if (ended) g.finished++
    else if (now - s.at > MAYBE_PLAYING_S) g.left++
  }
  return by
}

/** Every game played, begun or looked for in `(from, to]` (ms), the most played first. `runs` and `search` are PostHog's, null without it. */
export function compareGames(results: readonly ResultIn[], runs: { starts: readonly RunStart[]; finishes: readonly RunFinish[] } | null, search: ReadonlyMap<string, SearchOf> | null, from: number, to: number): GameCompare[] {
  const played = playersOf(results, from, to)
  const left = runs ? leftOf(runs.starts, runs.finishes, from, to) : new Map<string, { began: number; finished: number; left: number }>()
  return [...new Set([...played.keys(), ...left.keys(), ...(search?.keys() ?? [])])]
    .map((game): GameCompare => {
      const people = [...(played.get(game)?.people.values() ?? [])]
      const run = left.get(game)
      const s = search?.get(game)
      return {
        game,
        games: played.get(game)?.games ?? 0,
        players: people.length,
        replay: percent(people.filter((p) => p.games > 1).length, people.length),
        comeBack: percent(people.filter((p) => p.days.size > 1).length, people.length),
        began: run?.began ?? 0,
        left: run ? percent(run.left, run.left + run.finished) : null,
        endedTables: run ? run.left + run.finished : 0,
        leftTables: run?.left ?? 0,
        searches: s?.searches ?? 0,
        found: s ? percent(s.matched, s.searches) : null,
      }
    })
    .sort((a, b) => b.games - a.games || b.players - a.players || b.searches - a.searches || a.game.localeCompare(b.game))
}

/** Of everybody who finished a game in `(from, to]`, how many finished two different games or more, and how many came back another day, whatever the game. */
export function exploreOf(results: readonly ResultIn[], from: number, to: number): { players: number; severalGames: number; severalDays: number } {
  const games = new Map<string, Set<string>>()
  const days = new Map<string, Set<string>>()
  for (const [game, g] of playersOf(results, from, to))
    for (const [who, p] of g.people) {
      games.set(who, (games.get(who) ?? new Set()).add(game))
      days.set(who, new Set([...(days.get(who) ?? []), ...p.days]))
    }
  const several = (of: Map<string, Set<string>>) => [...of.values()].filter((set) => set.size > 1).length
  return { players: games.size, severalGames: several(games), severalDays: several(days) }
}

/** Of the accounts made in `(from, to]`, how many finished a game since, and how many finished one on two different days (Paris). */
export function newMembersOf(rows: { results: readonly ResultIn[]; signups: readonly { userId: string; createdAt: string }[] }, from: number, to: number): { accounts: number; played: number; cameBack: number } {
  const days = new Map<string, Set<string>>()
  for (const r of rows.results) if (r.endReason === "finished") for (const s of r.seats) if (s !== null) days.set(s, (days.get(s) ?? new Set()).add(parisDay(r.finishedAt)))
  const made = rows.signups.filter((s) => Date.parse(s.createdAt) > from && Date.parse(s.createdAt) <= to)
  return { accounts: made.length, played: made.filter((s) => days.has(s.userId)).length, cameBack: made.filter((s) => (days.get(s.userId)?.size ?? 0) > 1).length }
}

// ---------------------------------------------------------------- The last day

/** A game that ended, with its players in the order they came. */
export type RecapGame = {
  id: string
  game: string
  endedAt: string
  durationS: number | null
  ranked: boolean
  pace: string | null
  /** False for a game that was given up: its scores are those of the moment */
  finished: boolean
  /** How a table that plays together ended, null for the other games */
  together: "won" | "lost" | null
  players: { name: string; member: boolean; score: number | null; won: boolean }[]
}

// ---------------------------------------------------------------- The sentence at the head

/** Under this many in the two periods together, a change is noise. */
const ENOUGH = 10

/**
 * What changed the most against the period before, in one sentence; null when nothing moved more than chance would. The figures are
 * compared by how far the change is from what counts of that size do by themselves (its size over the square root of the sum), so that
 * 3 sign-ups instead of 1 do not hide 60 games instead of 30.
 */
export function headlineOf(overview: Pick<Overview, "newMembers" | "gamesFinished" | "players">, visitors: { value: number; previous: number } | null, before: string): string | null {
  const figures = [
    ...(visitors ? [{ label: "Visitors", ...visitors }] : []),
    { label: "New members", ...overview.newMembers },
    { label: "Games played", ...overview.gamesFinished },
    { label: "Players", ...overview.players },
  ]
    .map((f) => ({ ...f, force: f.value + f.previous < ENOUGH ? 0 : Math.abs(f.value - f.previous) / Math.sqrt(f.value + f.previous) }))
    .sort((a, b) => b.force - a.force)
  const top = figures[0]
  if (!top || top.force < 1.5) return null
  const by = change(top.value, top.previous)
  const n = (v: number) => v.toLocaleString("en-GB")
  return `${top.label} moved the most: ${n(top.value)}, ${by === null ? "from none" : `${by > 0 ? "up" : "down"} ${Math.abs(by)}% from ${n(top.previous)}`} in the ${before} before.`
}
