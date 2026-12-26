import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type LogEntry, type SecretHitlerEvent, type State } from "@secret-hitler/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Secret Hitler.
 *
 * Five players sit at a table, the fewest the game takes. Four of them never come back: the fifth plays for them, vote after vote, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). `humanMove` is the only part
 * that knows Secret Hitler. The game has no option that makes it shorter, so it is played to its end at a few seeds: what is asserted holds for any of them, never a count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
  { id: "dana", nickname: "Dana" },
  { id: "ed", nickname: "Ed" },
]

/**
 * What a human does on this board when the game waits for them, other than what the table plays for an absent player (the first choice clockwise, Nein, the first Policy): the last player offered,
 * Ja!, the last Policy held, no veto asked, a veto agreed to. A Ja! from the one present player and Nein from the absent ones still fail most votes, so the tracker enacts Policies and the game ends.
 */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  const phase = view.phase
  const hand = view.me?.hand ?? []
  switch (phase.kind) {
    case "nominate":
      return { type: "nominate", playerId, chancellor: phase.eligible.at(-1)! }
    case "vote":
      return { type: "vote", playerId, ja: true }
    case "president":
      return { type: "discard", playerId, policy: hand.at(-1)!.id }
    case "chancellor":
      return { type: "enact", playerId, policy: hand.at(-1)!.id }
    case "veto":
      return { type: "answerVeto", playerId, agree: true }
    case "investigate":
    case "specialElection":
      return { type: phase.kind, playerId, target: phase.targets.at(-1)! }
    case "execution":
      return { type: "execute", playerId, target: phase.targets.at(-1)! }
    case "peek":
      return { type: "endPeek", playerId }
    case "over":
      throw new Error("the game is over: nobody is waited for")
  }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "ed")
/** A table that has just started: the four others left two minutes ago, Ed is here. */
const openTable = (seed = 11) => rig.open({ present: ["ed"], seed })

const votesBy = (log: LogEntry<SecretHitlerEvent>[], playerId: string) => log.filter(({ event }) => event.kind === "voted" && event.player === playerId).length
const ABSENT = ["alice", "bob", "charlie", "dana"]

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the fifth player finish a game where the other four never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["ed"])
    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // each absent player was played for, at least for every vote they cast (every living player votes at each election)
    for (const absent of ABSENT) expect(takeovers[absent] ?? 0, absent).toBeGreaterThanOrEqual(votesBy(end.log, absent))
    for (const absent of ABSENT) expect(takeovers[absent] ?? 0, absent).toBeGreaterThan(0)
    // ...to the end of the game: everybody has a result, a team won, and nobody is waited for
    const results = GAME.view(end.state, "ed").results
    expect(results?.players).toHaveLength(5)
    expect(results?.winners.length).toBeGreaterThan(0)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("plays for every absent voter of the vote at once", () => {
    // play up to the first vote: the nomination is one player's, by takeover or by Ed
    let table = openTable()
    for (let i = 0; i < 4 && GAME.view(table.state, "ed").phase.kind !== "vote"; i++) {
      const waiting = waitingPlayers(GAME, table.state)
      table = waiting.includes("ed") ? rig.act(table, "ed") : takeover(wait(table, turnTimeout * SECOND), "ed").table
    }
    expect(GAME.view(table.state, "ed").phase.kind).toBe("vote")
    table = rig.act(table, "ed")
    expect(waitingPlayers(GAME, table.state)).toEqual(ABSENT)
    const { table: after, play } = takeover(wait(table, turnTimeout * SECOND), "ed")
    expect(play).toEqual(ABSENT)
    expect(GAME.view(after.state, "ed").phase.kind).not.toBe("vote")
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the four others have voted
    const start = openTable()
    const [target] = waitingPlayers(GAME, start.state)
    const voters = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    let table = wait({ ...start, seen }, turnTimeout * SECOND)
    for (const [i, voter] of voters.entries()) {
      const { table: next, play } = takeover(table, voter)
      table = next
      expect(play).toEqual(i < voters.length - 1 ? [] : [target])
    }
    // the nomination is made for them, and the round moves on to the vote, where everybody is waited for again
    expect(GAME.view(table.state, target!).phase.kind).toBe("vote")
  })
})
