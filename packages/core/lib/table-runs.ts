/**
 * The games that began and how each one ended, for the dashboard of the gamemaster (`/gamemaster`, "Games that began"): the owner
 * sees how many games are played to the end, and opens the replays of the ones that were not to see why. Pure (no I/O) for the tests;
 * `server/posthog.ts` reads the rows (`loadTableRuns`).
 *
 * The events carry no table code (`docs/analytics.md`), so a game is followed by what they do carry:
 * - it began with `game_started` (sent once, for its host) and ended with a `game_finished` of the same game and the same group (the
 *   hash of its players), after it and before that group began the game again;
 * - its players are the browser sessions that were on a board of that game (`/<slug>/game/:code`, the address PostHog keeps) around
 *   the minute it began: a guess by the game and the time, which two tables of one game begun in the same minutes would mix;
 * - the last time one of them was seen on the board says how long the game went on before it was left.
 */

/** A `game_started`: when (seconds since the epoch), the game, the group (null for a table of one) and the players. */
export type RunStart = { at: number; game: string; group: string | null; players: number }

/** A `game_finished`: when, the game and the group. */
export type RunFinish = { at: number; game: string; group: string | null }

/** A browser session on a board of `game`: from its first event there to its last (seconds), who it was, and its recording, if any. */
export type BoardSession = {
  id: string
  game: string
  first: number
  last: number
  /** The username PostHog knows the person by (`Alex#0042`, a guest's nickname), null when it knows none */
  name: string | null
  /** When the recording of the session begins (seconds), null when it was not recorded (no consent, too short…) */
  recordedFrom: number | null
}

export type RunState = "finished" | "abandoned" | "playing"

export type RunPlayer = {
  session: string
  name: string | null
  /** Seconds into the recording at which the game began (0 when the recording began after it), null with no recording */
  replayAt: number | null
}

export type Run = {
  at: number
  game: string
  players: number
  state: RunState
  /** From its start to its end, or to the last time a player was seen on the board (seconds), null when nobody was seen */
  lastedS: number | null
  /** The sessions seen at it, the recorded ones first */
  seen: RunPlayer[]
}

/** How long after it began a game may still be finished: past that, a game with no end is one that was left. */
export const FINISH_WITHIN_S = 6 * 3600
/** A game with no end whose players were seen on the board this recently is being played. */
export const PLAYING_WITHIN_S = 15 * 60
/** How far from the minute a game began a session on its board counts as one of its players. */
const AROUND_S = 10 * 60

const sameGroup = (a: { game: string; group: string | null }, b: { game: string; group: string | null }) => a.game === b.game && a.group === b.group

/** Every game that began, the latest first, with how it ended, how long it went on and who was seen at it. */
export function runsOf(starts: readonly RunStart[], finishes: readonly RunFinish[], sessions: readonly BoardSession[], now: number): Run[] {
  const sorted = [...starts].sort((a, b) => a.at - b.at)
  return sorted
    .map((start, i): Run => {
      // The group began the game again: this game ends there at the latest (a rematch is a new `game_started`)
      const next = sorted.slice(i + 1).find((s) => sameGroup(s, start))?.at ?? Infinity
      const until = Math.min(next, start.at + FINISH_WITHIN_S)
      const end = finishes.find((f) => sameGroup(f, start) && f.at >= start.at && f.at <= until)
      // The next game of the same players on the same board stops the time this one was played
      const nextAround = sorted.slice(i + 1).find((s) => s.game === start.game)?.at ?? Infinity
      const around = sessions.filter((s) => s.game === start.game && s.first <= start.at + AROUND_S && s.last >= start.at - AROUND_S)
      const lastSeen = around.length ? Math.min(Math.max(...around.map((s) => s.last)), nextAround) : null
      const lastedS = end ? end.at - start.at : lastSeen === null ? null : Math.max(0, lastSeen - start.at)
      const state: RunState = end ? "finished" : now - Math.max(start.at, lastSeen ?? start.at) < PLAYING_WITHIN_S ? "playing" : "abandoned"
      const seen = around
        .map((s): RunPlayer => ({ session: s.id, name: s.name, replayAt: s.recordedFrom === null ? null : Math.max(0, start.at - s.recordedFrom) }))
        .sort((a, b) => Number(b.replayAt !== null) - Number(a.replayAt !== null) || (a.name ?? "~").localeCompare(b.name ?? "~"))
      return { at: start.at, game: start.game, players: start.players, state, lastedS, seen }
    })
    .reverse()
}

export type RunTotals = { started: number; finished: number; abandoned: number; playing: number }

/** How many of `runs` began in `[from, to)` (seconds), by how they ended. */
export function runTotals(runs: readonly Run[], from: number, to: number): RunTotals {
  const totals: RunTotals = { started: 0, finished: 0, abandoned: 0, playing: 0 }
  for (const r of runs) {
    if (r.at < from || r.at >= to) continue
    totals.started++
    totals[r.state]++
  }
  return totals
}

/** The share of the games that ended one way or the other that were played to the end, in percent; null when none ended. */
export const finishRate = (t: RunTotals): number | null => (t.finished + t.abandoned > 0 ? Math.round((t.finished / (t.finished + t.abandoned)) * 100) : null)

export type RunGame = { game: string; started: number; finished: number; abandoned: number; rate: number | null }

/** Each game's runs in `[from, to)`, the most begun first. */
export function runsByGame(runs: readonly Run[], from: number, to: number): RunGame[] {
  const by = new Map<string, RunTotals>()
  for (const r of runs) {
    if (r.at < from || r.at >= to) continue
    const t = by.get(r.game) ?? { started: 0, finished: 0, abandoned: 0, playing: 0 }
    t.started++
    t[r.state]++
    by.set(r.game, t)
  }
  return [...by]
    .map(([game, t]) => ({ game, started: t.started, finished: t.finished, abandoned: t.abandoned, rate: finishRate(t) }))
    .sort((a, b) => b.started - a.started || a.game.localeCompare(b.game))
}

/** The address of a session's replay in PostHog, at the second the game began. */
export function replayUrl(host: string, project: string, session: string, at: number | null): string {
  const base = `${host.replace(/\/$/, "")}/project/${encodeURIComponent(project)}/replay/${encodeURIComponent(session)}`
  return at ? `${base}?t=${Math.round(at)}` : base
}
