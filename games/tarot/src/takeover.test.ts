import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type TarotOptions, type GameEvent, type LogEntry, type State } from "@tarot/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2) on Tarot.
 *
 * Four players sit at a table. Three of them never come back: the fourth one plays for them, vote after vote (every bid, the chien, then every trick), and finishes the game alone. Nothing here needs Supabase: the engine and
 * the voting rules of core are the real ones, the table, the clock and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
  { id: "dave", nickname: "Dave" },
]

/** What a human does on this board when the game waits for them: bids the lowest contract left (or passes), puts aside the first cards they may, announces no chelem, or plays the first card they may play. */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  if (view.phase === "bidding") return { type: "bid", playerId, said: view.contracts[0] ?? "pass" }
  if (view.phase === "calling") return { type: "call", playerId, cardId: view.me!.callable[0]! }
  if (view.phase === "discarding") return { type: "discard", playerId, cardIds: view.me!.discardable.slice(0, view.chien.count) }
  if (view.phase === "slam") return { type: "slam", playerId, announce: false }
  return { type: "playCard", playerId, cardId: view.me!.playable[0]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice, Bob and Dave left two minutes ago, Charlie is here. A short game, of 3 rounds */
const openTable = (options: Partial<TarotOptions> = {}) => rig.open({ present: ["charlie"], options: { rounds: 3, ...options } })

const cardsPlayedBy = (log: LogEntry<GameEvent>[], playerId: string) => log.filter(({ event }) => event.type === "cardPlayed" && event.playerId === playerId).length

describe("absent players", () => {
  it("lets the last player finish a game where the other three never came back", () => {
    const table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    expect(table.state.phase).toBe("bidding")
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice"])

    // Nobody moves for a whole delay. Charlie is the only present member, so his vote is enough: Alice bids
    const { table: next, play } = takeover(wait(table, turnTimeout * SECOND), "charlie")
    expect(play).toEqual(["alice"])
    expect(next.votes).toEqual([])

    // Then the bids and the tricks, round after round, until the end of the game
    const { table: end } = finishAlone(next)
    expect(end.state.phase).toBe("over")
    const rounds = end.state.players[0]!.scores.length
    // everybody played their 18 cards of every round, the absent players through the takeover
    expect(PLAYERS.map((player) => cardsPlayedBy(end.log, player.id))).toEqual(PLAYERS.map(() => rounds * 18))
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(4)
    expect(results?.winners.length).toBeGreaterThan(0)
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the three others have voted
    const table = openTable()
    const [target] = waitingPlayers(GAME, table.state)
    const others = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(table.now)]))
    let quiet = wait({ ...table, seen }, turnTimeout * SECOND)
    for (const [k, voter] of others.entries()) {
      const vote = takeover(quiet, voter)
      quiet = vote.table
      if (k < others.length - 1) {
        expect(vote.play).toEqual([])
        expect(waitingPlayers(GAME, quiet.state)).toEqual([target])
      } else expect(vote.play).toEqual([target])
    }
    expect(waitingPlayers(GAME, quiet.state)).not.toContain(target)
  })
})
