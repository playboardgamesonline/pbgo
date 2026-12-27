import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type GameEvent, type HeartsOptions, type LogEntry, type State } from "@hearts/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2) on Hearts.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote (the pass of each round, a simultaneous step, then every trick), and finishes the game alone. Nothing here
 * needs Supabase: the engine and the voting rules of core are the real ones, the table, the clock and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: gives the first three cards of their hand, or plays the first card they may play. */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  if (view.phase === "passing") return { type: "passCards", playerId, cardIds: view.me!.hand.slice(0, 3).map((card) => card.id) }
  return { type: "playCard", playerId, cardId: view.me!.playable[0]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { act, takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. A short game, to 50 points */
const openTable = (options: Partial<HeartsOptions> = {}) => rig.open({ present: ["charlie"], options: { target: 50, ...options } })

const cardsPlayedBy = (log: LogEntry<GameEvent>[], playerId: string) => log.filter(({ event }) => event.type === "cardPlayed" && event.playerId === playerId).length

describe("absent players", () => {
  it("lets the third player finish a game where the other two never came back", () => {
    let table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    expect(table.state.phase).toBe("passing")
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice", "bob", "charlie"])

    // The simultaneous step: Charlie gives his cards, the game now waits for the other two
    table = act(table, "charlie")
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice", "bob"])

    // Nobody moves for a whole delay. Charlie is the only present member, so his vote for both is enough: they give their cards in the same write
    const { table: playing, play } = takeover(wait(table, turnTimeout * SECOND), "charlie")
    expect(play).toEqual(["alice", "bob"])
    expect(playing.state.phase).toBe("playing")
    expect(playing.votes).toEqual([])

    // Then the tricks, round after round, until the end of the game
    const { table: end } = finishAlone(playing)
    expect(end.state.phase).toBe("over")
    const rounds = end.state.players[0]!.pointsPerRound.length
    // three players hold 17 cards each round: everybody played every card of every round, the absent players through the takeover
    expect(PLAYERS.map((player) => cardsPlayedBy(end.log, player.id))).toEqual([rounds * 17, rounds * 17, rounds * 17])
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners.length).toBeGreaterThan(0)
  })

  it("plays for one absent player of the pass at a time when asked to", () => {
    const table = act(openTable(), "charlie")
    const first = takeover(wait(table, turnTimeout * SECOND), "charlie", ["alice"])
    expect(first.play).toEqual(["alice"])
    expect(first.table.state.phase).toBe("passing")
    expect(waitingPlayers(GAME, first.table.state)).toEqual(["bob"])

    const second = takeover(wait(first.table, turnTimeout * SECOND), "charlie", ["bob"])
    expect(second.play).toEqual(["bob"])
    expect(second.table.state.phase).toBe("playing")
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time, and the first trick is under way: the player the game waits for is played for once the two others have voted
    const passed = takeover(wait(act(openTable(), "charlie"), turnTimeout * SECOND), "charlie").table
    const [target] = waitingPlayers(GAME, passed.state)
    const [first, second] = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(passed.now)]))
    const quiet = wait({ ...passed, seen }, turnTimeout * SECOND)

    const one = takeover(quiet, first!)
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual([target])
    expect(one.table.votes).toHaveLength(1)

    const two = takeover(one.table, second!)
    expect(two.play).toEqual([target])
    expect(waitingPlayers(GAME, two.table.state)).not.toContain(target)
  })
})
