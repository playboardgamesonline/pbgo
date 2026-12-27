import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type BeloteOptions, type GameEvent, type LogEntry, type State } from "@belote/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2) on Belote.
 *
 * Four players sit at a table. Three of them never come back: the fourth one plays for them, vote after vote (every bid, then every trick), and finishes the game alone. Nothing here needs Supabase: the engine and
 * the voting rules of core are the real ones, the table, the clock and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
  { id: "dave", nickname: "Dave" },
]

/** What a human does on this board when the game waits for them: takes the card turned up (or the first other suit), or plays the first card they may play. */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  if (view.phase === "bidding") return view.bidTurn === 1 ? { type: "bid", playerId, take: true } : { type: "bid", playerId, take: true, suit: (["clubs", "diamonds", "spades", "hearts"] as const).find((suit) => suit !== view.turned!.suit)! }
  return { type: "playCard", playerId, cardId: view.me!.playable[0]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice, Bob and Dave left two minutes ago, Charlie is here. A short game, to 500 points */
const openTable = (options: Partial<BeloteOptions> = {}) => rig.open({ present: ["charlie"], options: { target: 500, ...options } })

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
    const rounds = end.state.teams[0].pointsPerRound.length
    // everybody played their eight cards of every round, the absent players through the takeover
    expect(PLAYERS.map((player) => cardsPlayedBy(end.log, player.id))).toEqual(PLAYERS.map(() => rounds * 8))
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(4)
    expect(results?.winners).toHaveLength(2)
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
