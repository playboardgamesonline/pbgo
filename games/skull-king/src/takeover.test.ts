import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type LogEntry, type SkullKingEvent, type State } from "@skull-king/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Skull King.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone. The bids are a simultaneous step (everybody bids at once, p. 6), the tricks are one player at a time, and between two
 * rounds the next dealer deals.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). Adapt this file with the engine: `humanMove` is the
 * only part that knows Skull King. The game has no option that makes it shorter (ten rounds, and more while the highest total is tied), so it is played to its end at a few seeds: what is asserted holds for any of them, never a count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/**
 * What a human does on this board when the game waits for them: bids one trick (none in a round of one card, where a bid of one is still allowed: the board offers every bid from 0 to the cards dealt); on their turn plays the first card the view lets them
 * play, the Tigress as an Escape; between two rounds deals the next one, when the deal is theirs.
 */
function humanMove(state: State, playerId: string): Action {
  const { me, phase, cards } = GAME.view(state, playerId)
  switch (phase.kind) {
    case "bid":
      return { type: "bid", playerId, amount: Math.min(1, cards) }
    case "play": {
      const card = me!.playable[0]!
      const face = me!.hand.find((held) => held.id === card)!
      return face.type === "tigress" ? { type: "play", playerId, card, as: "escape" } : { type: "play", playerId, card }
    }
    case "between":
      return { type: "deal", playerId }
    case "over":
      throw new Error("the game is over: nobody is waited for")
  }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 20_000 })
const { act, takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = (seed = 11) => rig.open({ present: ["charlie"], seed })

/** The cards a player played in the log: the moves they made, whoever made them (an absent player's are the takeover's) */
const cardsPlayedBy = (log: LogEntry<SkullKingEvent>[], playerId: string) => log.filter(({ event }) => event.kind === "play" && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    let table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    // The bids of the first round: everybody at once
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice", "bob", "charlie"])

    // Charlie bids; nobody else moves for a whole delay, and his vote is enough for both: they bid in the same write
    table = act(table, "charlie")
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice", "bob"])
    const { table: bid, play } = takeover(wait(table, turnTimeout * SECOND), "charlie")
    expect(play).toEqual(["alice", "bob"])
    expect(GAME.view(bid.state, "charlie").phase.kind).toBe("play")

    // Then the tricks and the deals, round after round, to the end of the game
    const { table: end, takeovers } = finishAlone(bid)
    expect(GAME.isOver(end.state)).toBe(true)
    // The absent players were played for: they bid, played their cards and dealt when the deal was theirs
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, "alice")).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, "bob")).toBeGreaterThan(0)
    // ...to the end of the game: everybody has a result, one player won, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners).toHaveLength(1)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("plays for one absent player of the bids at a time when asked to", () => {
    const table = act(openTable(), "charlie")
    const first = takeover(wait(table, turnTimeout * SECOND), "charlie", ["alice"])
    expect(first.play).toEqual(["alice"])
    expect(waitingPlayers(GAME, first.table.state)).toEqual(["bob"])

    const second = takeover(wait(first.table, turnTimeout * SECOND), "charlie", ["bob"])
    expect(second.play).toEqual(["bob"])
    expect(GAME.view(second.table.state, "charlie").phase.kind).toBe("play")
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time, and everybody but one has bid: that one is played for once the two others have voted
    const start = openTable()
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    const bids = act(act({ ...start, seen }, "alice"), "bob")
    const [target] = waitingPlayers(GAME, bids.state)
    expect(target).toBe("charlie")
    const quiet = wait({ ...bids, seen: Object.fromEntries(PLAYERS.map((player) => [player.id, iso(bids.now)])) }, turnTimeout * SECOND)

    const one = takeover(quiet, "alice")
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual(["charlie"])
    expect(one.table.votes).toHaveLength(1)

    const two = takeover(one.table, "bob")
    expect(two.play).toEqual(["charlie"])
    // Charlie's bid was the last one: the bids are shown and the tricks begin (Charlie may well lead the first one)
    const view = GAME.view(two.table.state, "alice")
    expect(view.phase.kind).toBe("play")
    expect(view.players.every((player) => player.bid !== null)).toBe(true)
  })
})
