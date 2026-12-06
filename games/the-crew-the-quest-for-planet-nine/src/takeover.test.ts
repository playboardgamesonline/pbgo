import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type CrewEvent, type LogEntry, type State } from "@the-crew-the-quest-for-planet-nine/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on The Crew.
 *
 * Three players sit at a table and play mission 1. Two of them never come back: the third one plays for them, vote after vote, and completes the mission alone, attempt after attempt (the rig plays with
 * no clock, so the commander of a lost attempt deals the next one).
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core
 * (`takeoverRig`). Adapt this file with the engine: `humanMove` is the only part that knows The Crew. A mission is played until it is completed, so it is played to its end at a few seeds: what is
 * asserted holds for any of them, never a count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/**
 * What a human does on this board when the game waits for them, read from the view: the first task card left, the first card the board lets them play, nothing to say in the window before a trick, no
 * proposal and a proposal accepted, the first card of their hand that is not a rocket in the distress pass, the answer no, the first member the commander may pick, JARVIS after the commander, the tokens
 * as laid, the deal of the next attempt.
 */
function humanMove(state: State, playerId: string): Action {
  const { me, phase, tasks } = GAME.view(state, playerId)
  switch (phase.kind) {
    case "seat":
      return { type: "seatJarvis", playerId, after: "commander" }
    case "tokens":
    case "window":
      return { type: "skip", playerId }
    case "take":
      return { type: "take", playerId, task: tasks.findIndex((task) => task.owner === null) }
    case "answer":
      return { type: "answer", playerId, yes: false }
    case "pick":
      return { type: "pick", playerId, member: phase.allowed[0]! }
    case "decide":
      if (phase.proposal) return { type: "accept", playerId }
      return phase.about === "roles" ? { type: "propose", playerId, first: 0, last: 1 } : { type: "skip", playerId }
    case "give":
      return { type: "give", playerId, card: me!.hand.find((card) => !card.type.startsWith("rocket"))!.id }
    case "play":
      return { type: "play", playerId, card: me!.playable[0]! }
    case "lost":
      return { type: "deal", playerId }
    case "won":
      throw new Error("the mission is completed: nobody is waited for")
  }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 20_000 })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = (seed = 11) => rig.open({ present: ["charlie"], seed })

/** The cards a member played in the log: the moves made for them, whoever made them (an absent player's are the takeover's) */
const cardsPlayedBy = (log: LogEntry<CrewEvent>[], member: number) => log.filter(({ event }) => event.kind === "play" && event.member === member).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player complete a mission where the other two never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])

    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // The absent players were played for: they took tasks, played their cards and dealt when the deal was theirs
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, 0)).toBeGreaterThan(0)
    expect(cardsPlayedBy(end.log, 1)).toBeGreaterThan(0)
    // ...to the end of the mission: everybody won it together, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.coop).toBe("won")
    expect(results?.winners).toEqual(["alice", "bob", "charlie"])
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
  })
})
