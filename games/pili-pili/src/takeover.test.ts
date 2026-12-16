import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type LogEntry, type PiliPiliEvent, type State } from "@pili-pili/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Pili Pili.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone. The bets are one player after the other from the dealer, the tricks
 * one player at a time (every player at once with Together), the missions add steps where everybody chooses at once (Pass, Partner) and one where the winner of a trick picks a player (Swap), and between two
 * rounds the next dealer deals: the rig plays no clock.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core
 * (`takeoverRig`). `humanMove` is the only part that knows Pili Pili. A game ends when a player reaches six Pilis, so it is played to its end at a few seeds: what is asserted holds for any of them.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: the first move the view offers, a bet of one when they may, the Joker at 30. */
function humanMove(state: State, playerId: string): Action {
  const { me, phase, mission, players } = GAME.view(state, playerId)
  const other = players.find((player) => player.id !== playerId)!.id
  switch (phase.kind) {
    case "bet":
      return { type: "bet", playerId, amount: me!.bets.includes(1) ? 1 : me!.bets[0]! }
    case "pass":
      return { type: "pass", playerId, cards: me!.hand.slice(0, mission?.kind === "pass" ? mission.count : 0).map((card) => card.id) }
    case "partner":
      return { type: "partner", playerId, target: other }
    case "play": {
      const card = me!.playable[0]!
      return me!.hand.find((held) => held.id === card)?.type === "joker" ? { type: "play", playerId, card, value: 30 } : { type: "play", playerId, card }
    }
    case "pick":
      return { type: "swap", playerId, target: other }
    case "give":
      return { type: "give", playerId, card: me!.hand[0]!.id }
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
const cardsPlayedBy = (log: LogEntry<PiliPiliEvent>[], playerId: string) => log.filter(({ event }) => event.kind === "play" && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // The absent players were played for: they bet and played their cards
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, "alice")).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, "bob")).toBeGreaterThan(0)
    // ...to the end of the game: everybody has a result, somebody won, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners.length).toBeGreaterThan(0)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("plays for the player who bets, one at a time", () => {
    const table = openTable()
    const [first] = waitingPlayers(GAME, table.state)
    const start = first === "charlie" ? act(table, "charlie") : table
    const [target] = waitingPlayers(GAME, start.state)
    expect(target).not.toBe("charlie")
    const played = takeover(wait(start, turnTimeout * SECOND), "charlie")
    expect(played.play).toEqual([target])
    expect(waitingPlayers(GAME, played.table.state)).not.toContain(target)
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
