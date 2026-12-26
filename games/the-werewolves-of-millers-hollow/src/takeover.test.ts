import { describe, expect, it } from "vitest"
import { GAME, debugCommands, waitingPlayers, type Action, type State } from "@the-werewolves-of-millers-hollow/engine"
import { SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on The Werewolves of Miller's Hollow.
 *
 * Nobody is waited for at night: who acts there is a secret, and the clock ends each step, which the rig does not play. By day the game waits for every living player (the debate, the votes), and for the dead
 * Hunter or Sheriff: those are the steps a present player plays for the absent ones. `humanMove` is the only part that knows the game.
 */

const PLAYERS = ["alice", "bob", "charlie", "dan", "eve", "francine", "gus", "hal"].map((id) => ({ id, nickname: id.toUpperCase() }))

/** What a human does on this board when the game waits for them: ready to vote, a vote for nobody, a shot at nobody, the first living player as Sheriff. */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  switch (view.phase) {
    case "debate":
      return { type: "ready", playerId }
    case "hunter":
      return { type: "shoot", playerId, target: null }
    case "succession":
      return { type: "name", playerId, target: view.players.find((seat) => seat.alive)!.id }
    default:
      return { type: "vote", playerId, target: null }
  }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { act, takeover, wait, turnTimeout } = rig

/** A table on its first morning, the night played by its clock: Alice is the only one here. */
function morning() {
  const table = rig.open({ present: ["alice"], options: { sheriff: true } })
  let state = table.state
  while (!["election", "debate"].includes(state.phase)) state = debugCommands.turn(state)
  return { ...table, state }
}

describe("absent players", () => {
  it("lets a present player end the day for the absent ones", () => {
    let table = morning()
    const living = waitingPlayers(GAME, table.state)
    expect(living.length).toBeGreaterThan(0)
    if (living.includes("alice")) table = act(table, "alice")
    const { table: after, play } = takeover(wait(table, turnTimeout * SECOND), "alice")
    expect(play.length).toBeGreaterThan(0)
    expect(waitingPlayers(GAME, after.state).filter((id) => play.includes(id) && after.state.phase === table.state.phase)).toEqual([])
  })
})
