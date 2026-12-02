import { describe, expect, it } from "vitest"
import { GAME, partsOf, waitingPlayers, type Action, type HanabiEvent, type LogEntry, type State } from "@hanabi/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Hanabi.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). Adapt this file with the engine: `humanMove` is the
 * only part that knows Hanabi. The game has no option that makes it shorter (its length is the draw pile), so it is played to its end at a few seeds: what is asserted holds for any of them, never a count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/**
 * What a human does on this board when the game waits for them (one player at a time, whatever the step): gives the next player the value of the first card of their hand while a blue token is in the lid, else discards the last card of their own hand,
 * else (the lid holds the 8 and the clue is still refused, which does not happen) plays its first card. A card is pressed by its id, never by its face: the player does not see their own.
 */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  const seat = view.hands.findIndex((hand) => hand.playerId === playerId)
  const next = view.hands[(seat + 1) % view.hands.length]!
  const mine = view.hands[seat]!.cards
  const face = next.cards[0]?.face
  if (view.can.clue && face) return { type: "clue", playerId, target: next.playerId, value: partsOf(face).value }
  if (view.can.discard) return { type: "discard", playerId, card: mine.at(-1)!.id }
  return { type: "play", playerId, card: mine[0]!.id }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 2000 })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = (seed = 11) => rig.open({ present: ["charlie"], seed })

/** The moves of a turn that a player made, as the log tells them: information given, a card discarded, a card played (a mistake is a card played too) */
const turnsOf = (log: LogEntry<HanabiEvent>[], playerId: string) => log.filter(({ event }) => (event.kind === "clue" || event.kind === "discard" || event.kind === "play" || event.kind === "mistake") && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    // One player at a time: the vote of Charlie is for that one player
    expect(waitingPlayers(GAME, table.state)).toHaveLength(1)

    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // Turn after turn, the absent players were played for: a clue, a discard or a card played, never a move of a hand
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(turnsOf(end.log, "alice")).toBeGreaterThan(0)
    expect(turnsOf(end.log, "bob")).toBeGreaterThan(0)
    // ...to the end of the game: everybody has a result, played together, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.coop).toBeDefined()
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
