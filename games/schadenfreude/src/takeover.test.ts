import { type Action, GAME, type GameEvent, type LogEntry, type State, waitingPlayers } from "@schadenfreude/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"
import { describe, expect, it } from "vitest"

/**
 * Acceptance test of the takeover of absent players, on Schadenfreude: three players sit at a table, two never come back, and the third plays for them, vote after vote, to the end of the game.
 * Nothing here needs Supabase: the engine and the voting rules of core are the real ones, the table and the clock are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: plays the first card they may */
const humanMove = (state: State, playerId: string): Action => ({ type: "play", playerId, card: GAME.view(state, playerId).me!.playable[0]! })

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 20_000 })
const { takeover, wait, turnTimeout } = rig
const cardsPlayedBy = (log: LogEntry<GameEvent>[], playerId: string) => log.filter(({ event }) => event.type === "play" && event.playerId === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    const table = rig.open({ present: ["charlie"], seed })
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = rig.finishAlone(table, "charlie")
    expect(GAME.isOver(end.state)).toBe(true)
    // everybody played the twelve cards of every round, the absent players through the takeover
    const cards = end.state.scores.length * 12
    expect(PLAYERS.map((player) => cardsPlayedBy(end.log, player.id))).toEqual([cards, cards, cards])
    expect(takeovers).toEqual({ alice: cards, bob: cards })
    expect(GAME.view(end.state, "charlie").results?.players).toHaveLength(3)
  })

  it("needs the vote of every present player other than the one played for", () => {
    const start = rig.open({ present: ["charlie"], seed: 11 })
    const [target] = waitingPlayers(GAME, start.state)
    const [first, second] = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)

    const one = takeover(quiet, first!)
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual([target])

    const two = takeover(one.table, second!)
    expect(two.play).toEqual([target])
    expect(waitingPlayers(GAME, two.table.state)).not.toContain(target)
  })
})
