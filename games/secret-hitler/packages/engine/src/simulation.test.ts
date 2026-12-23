import { simulate } from "@pbgo/engine-kit/testing"
import { afterAll, describe, expect, it } from "vitest"
import { GAME } from "./game"
import { newState, problems, randomAction, rolesOf, seedOf } from "./test-utils"
import type { Action, SecretHitlerEvent, State } from "./types"

/**
 * Whole games, played at random and checked after every move. Tables of 5 to 10 play to the end, a third of the moves played for an absent player. After each move this file checks the invariants of
 * the rules (`problems`) and the move against the booklet, written again here from the roles and the parties as a small model that is not the engine's: the majority of a vote, the Election Tracker,
 * the term limits of a nomination, and the four ways a game ends. A tally says which cases the games met, each expected at least once.
 */

const found = new Map<string, { count: number; examples: string[] }>()
function flag(name: string, detail: string): void {
  const bucket = found.get(name) ?? { count: 0, examples: [] }
  bucket.count++
  if (bucket.examples.length < 3) bucket.examples.push(detail)
  found.set(name, bucket)
}

const tally: Record<string, number> = {}
const count = (name: string) => (tally[name] = (tally[name] ?? 0) + 1)

// --- The booklet, written again

const living = (s: State) => s.seats.map((_, seat) => seat).filter((seat) => !s.executed.includes(seat))

/** The seats a Presidential Candidate may not nominate (pp. 3-4): the last elected President and Chancellor, the Chancellor alone with five or fewer living. */
function barred(s: State): number[] {
  if (s.lastElected === null) return []
  return living(s).length <= 5 ? [s.lastElected.chancellor] : [s.lastElected.president, s.lastElected.chancellor]
}

/** How the booklet ends the game after `after` (pp. 2, 4-5), or null. */
function bookletEnd(before: State, after: State): string | null {
  const roles = rolesOf(after)
  if (after.liberal.length === 5) return "liberalPolicies"
  if (after.fascist.length === 6) return "fascistPolicies"
  if (after.executed.some((seat) => roles[seat] === "hitler")) return "hitlerExecuted"
  if (before.phase === "vote" && after.phase !== "vote" && before.fascist.length >= 3 && roles[before.chancellor!] === "hitler" && after.hand.length === 0 && after.ending !== null) return "hitlerElected"
  return null
}

type Move = { at: string; before: State; action: Action | null; after: State; events: SecretHitlerEvent[] }

function checkMove({ at, before, action, after, events }: Move): void {
  const ok = (name: string, condition: boolean) => {
    if (!condition) flag(name, `${at} ${action === null ? "(played for)" : JSON.stringify(action)}`)
  }
  for (const problem of problems(after)) flag(problem, at)
  ok("a track lost a Policy", after.liberal.length >= before.liberal.length && after.fascist.length >= before.fascist.length)
  ok("more than one Policy enacted by a move", after.liberal.length + after.fascist.length - before.liberal.length - before.fascist.length <= 1)
  if (before.phase === "nominate" && after.chancellor !== null) ok("a barred player was nominated", !barred(before).includes(after.chancellor) && after.chancellor !== before.president)
  const election = events.find((e) => e.kind === "election")
  if (election?.kind === "election") {
    count("elections")
    const ja = election.ballots.filter((b) => b.ja).length
    ok("the majority of Ja! decides the vote", election.elected === ja > election.ballots.length - ja)
    ok("every living player voted", election.ballots.length === living(before).length)
    if (!election.elected) {
      count("failed")
      ok("a failed vote moves the Election Tracker", after.tracker === before.tracker + 1 || (before.tracker === 2 && after.tracker === 0) || after.ending !== null)
    }
  }
  for (const event of events) {
    count(event.kind)
    if (event.kind === "chaos") ok("chaos forgets the term limits", after.lastElected === null)
    if (event.kind === "vetoAnswered") count(event.agree ? "veto agreed" : "veto refused")
    if (event.kind === "power") count(`power ${event.power}`)
  }
  const end = after.ending
  if (end !== null) {
    count(`ending ${end}`)
    ok("the game ends the way the booklet says", bookletEnd(before, after) === end)
    const winner = end === "liberalPolicies" || end === "hitlerExecuted" ? "liberal" : "fascist"
    const roles = rolesOf(after)
    const team = after.seats.filter((_, seat) => (roles[seat] === "liberal" ? "liberal" : "fascist") === winner)
    ok("the winning team wins", JSON.stringify(GAME.view(after, null).results?.winners) === JSON.stringify(team))
  } else ok("a full track and no end", bookletEnd(before, after) === null)
}

describe("whole games, at random", () => {
  afterAll(() => {
    // every case of the rules was met at least once
    for (const name of ["failed", "chaos", "reshuffled", "vetoAsked", "veto agreed", "veto refused", "power investigate", "power specialElection", "power peek", "power execution"]) {
      expect(tally[name] ?? 0, name).toBeGreaterThan(0)
    }
    for (const end of ["liberalPolicies", "fascistPolicies", "hitlerExecuted", "hitlerElected"]) expect(tally[`ending ${end}`] ?? 0, end).toBeGreaterThan(0)
  })

  for (let n = 5; n <= 10; n++) {
    it(`plays games of ${n} to the end, checking every move against the booklet`, () => {
      for (let i = 0; i < 40; i++) {
        const seed = seedOf(n * 100 + i)
        const run = simulate<State, Action, SecretHitlerEvent>(GAME, {
          state: newState(n, seed),
          seed: i + 1,
          label: `${n} players, game ${i}`,
          away: 1 / 3,
          randomAction,
          onMove: (move) => checkMove(move),
        })
        expect(run.problems).toEqual([])
        expect(run.over).toBe(true)
        count("games")
      }
      expect([...found].map(([name, { count, examples }]) => `${name} ×${count}: ${examples.join(" | ")}`)).toEqual([])
    })
  }
})
