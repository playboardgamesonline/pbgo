import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type DnupEvent, type LogEntry, type State } from "@dnup/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on dnup.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). Adapt this file with the engine: `humanMove` is the
 * only part that knows dnup. The game has no option that makes it shorter (4 letter tokens win), so it is played to its end at a few seeds: what is asserted holds for any of them, never a count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/**
 * What a human does on this board when the game waits for them: deals the next round; on their turn plays the first set the view offers (the lowest value, as many cards of it as may be played), and rotates their hand when it offers none. (dnup waits
 * for one player at a time, whatever the step.)
 */
function humanMove(state: State, playerId: string): Action {
  const { me, phase } = GAME.view(state, playerId)
  if (phase.kind === "between") return { type: "deal", playerId }
  const [first] = me!.moves!.play
  if (first === undefined) return { type: "rotate", playerId }
  const size = Math.max(...first.sizes)
  return { type: "play", playerId, cards: me!.hand.filter((face) => face.value === first.value).slice(0, size).map((face) => face.id) }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 3000 })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = (seed = 11) => rig.open({ present: ["charlie"], seed })

/** The moves of a player in the log: the actions they took, whoever took them (an absent player's are the takeover's). */
const movesBy = (log: LogEntry<DnupEvent>[], playerId: string) => log.filter(({ event }) => (event.kind === "play" || event.kind === "rotate") && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    // One player at a time, whatever the step: the vote of Charlie is for that one player
    expect(waitingPlayers(GAME, table.state)).toHaveLength(1)

    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // Round after round, the absent players were played for: they played a set or rotated their hand on their turn, and dealt when they won a round
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(movesBy(end.log, "alice")).toBeGreaterThan(0)
    expect(movesBy(end.log, "bob")).toBeGreaterThan(0)
    // ...to the end of the game: everybody has a result, one player won, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners).toHaveLength(1)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the two others have voted
    const start = openTable()
    const [target] = waitingPlayers(GAME, start.state)
    const [first, second] = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)

    const one = takeover(quiet, first!)
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual([target])
    expect(one.table.votes).toHaveLength(1)

    const two = takeover(one.table, second!)
    expect(two.play).toEqual([target])
    expect(waitingPlayers(GAME, two.table.state)).not.toContain(target)
  })
})
