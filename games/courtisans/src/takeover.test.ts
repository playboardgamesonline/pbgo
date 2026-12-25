import { describe, expect, it } from "vitest"
import { type Action, type CourtisansEvent, GAME, type LogEntry, type State, waitingPlayers } from "@courtisans/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Courtisans.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone. The game goes
 * turn by turn from the first second.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`).
 * Adapt this file with the engine: `humanMove` is the only part that knows Courtisans.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: plays the first card of their hand in the first zone that is still free. */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  const zone = view.availableZones[0]!
  const other = view.players.find((player) => player.id !== playerId)!.id
  const target = zone === "table" ? ({ zone: "table", level: "up" } as const) : ({ zone: "domain", playerId: zone === "domain" ? playerId : other } as const)
  return { type: "playCard", playerId, cardId: view.me!.hand[0]!.id, target }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = () => rig.open({ present: ["charlie"] })

const cardsPlayedBy = (log: LogEntry<CourtisansEvent>[], playerId: string) => log.filter(({ event }) => event.type === "cardPlayed" && event.playerId === playerId).length

describe("absent players", () => {
  it("lets the third player finish a game where the other two never came back", () => {
    const table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // The absent players were played for, turn after turn, and every card of the game was played by somebody
    expect(takeovers.alice).toBeGreaterThan(1)
    expect(takeovers.bob).toBeGreaterThan(1)
    expect(cardsPlayedBy(end.log, "alice")).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, "bob")).toBeGreaterThan(0)
    expect(PLAYERS.reduce((sum, player) => sum + cardsPlayedBy(end.log, player.id), 0)).toBe(72)
    // ...and everybody has a result, and somebody won
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners.length).toBeGreaterThan(0)
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the two others have voted
    const start = openTable()
    const [target] = waitingPlayers(GAME, start.state)
    expect(waitingPlayers(GAME, start.state)).toHaveLength(1)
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
