import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type GameEvent, type LogEntry, type State } from "@yams/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2) on Yam's.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote (every roll and every box), and finishes the game alone. Nothing here needs Supabase: the engine and the
 * voting rules of core are the real ones, the table, the clock and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: rolls once, then writes the dice in the first free box */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  if (view.rolls === 0) return { type: "roll", playerId }
  const me = view.players.find((player) => player.id === playerId)!
  const box = me.scores.findIndex((score) => score === null)
  return { type: "score", playerId, category: ["ones", "twos", "threes", "fours", "fives", "sixes", "threeKind", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yams", "chance"][box]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
const openTable = () => rig.open({ present: ["charlie"], options: {} })

const rollsBy = (log: LogEntry<GameEvent>[], playerId: string) => log.filter(({ event }) => event.type === "rolled" && event.playerId === playerId).length

describe("absent players", () => {
  it("lets the third player finish a game where the other two never came back", () => {
    const table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    expect(waitingPlayers(GAME, table.state)).toEqual(["alice"])

    const { table: next, play } = takeover(wait(table, turnTimeout * SECOND), "charlie")
    expect(play).toEqual(["alice"])
    expect(next.votes).toEqual([])

    const { table: end } = finishAlone(next)
    expect(end.state.phase).toBe("over")
    // every player filled the 13 boxes, the absent players through the takeover (a roll each turn at least)
    for (const player of end.state.players) expect(player.scores.every((score) => score !== null)).toBe(true)
    for (const player of PLAYERS) expect(rollsBy(end.log, player.id)).toBeGreaterThanOrEqual(13)
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners.length).toBeGreaterThan(0)
  })

  it("needs the vote of every present player other than the one played for", () => {
    const table = openTable()
    const [target] = waitingPlayers(GAME, table.state)
    const others = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(table.now)]))
    let quiet = wait({ ...table, seen }, turnTimeout * SECOND)
    for (const [k, voter] of others.entries()) {
      const vote = takeover(quiet, voter)
      quiet = vote.table
      if (k < others.length - 1) expect(vote.play).toEqual([])
      else expect(vote.play).toEqual([target])
    }
  })
})
