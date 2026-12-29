import { createRng, deadlineOf, playFor, stepOf } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./flow"
import { GAME } from "./game"
import { waitingFor } from "./machine"
import { players, problems, randomAction, refusal, seedOf } from "./test-utils"
import { type Action, OMENS_ERROR_CODES, type State } from "./types"

// Whole games at random, half of them on the clock of the break, with some players away: the invariants hold after every move, junk is refused, every step is met and every game ends.
describe("whole games played at random", () => {
  const seen = new Set<string>()

  it.each([4, 5, 6])("keep the rules at %i players", (n) => {
    for (let i = 0; i < 120; i++) {
      const rng = createRng(seedOf(i * 7 + n))
      const clocked = i % 2 === 0
      let clock = 0
      let s: State = deepFreeze(GAME.setup({ players: players(n), options: {}, seed: seedOf(i * 10 + n) }))
      for (let moves = 0; !GAME.isOver(s); moves++) {
        if (moves > 2_000) throw new Error("the game does not end")
        expect(problems(s), `game ${i}, move ${moves}`).toEqual([])
        seen.add(s.stage.kind)
        if (moves % 11 === 0) {
          const someone = waitingFor(s)[0] ?? "ann"
          for (const action of [null, "play", {}, { type: "fly", playerId: someone }, { type: "play", playerId: someone, card: -1 }, { type: "take", playerId: someone, target: someone }, { type: "choose", playerId: "zed", card: 1 }, { type: "nextRound", playerId: someone }]) {
            expect(OMENS_ERROR_CODES as readonly string[]).toContain(refusal(() => step(s, action as Action)))
          }
        }
        clock += 1000
        const due = deadlineOf(GAME, s)
        if (due) {
          clock = Math.max(clock, due.at)
          s = deepFreeze(stepOf(GAME, s, { ...due.action, at: due.at }).state)
        } else if (rng() < 0.15) s = deepFreeze(playFor(GAME, s, waitingFor(s)[0]!, clocked ? clock : undefined))
        else s = deepFreeze(step(s, { ...randomAction(s, rng), ...(clocked ? { at: clock } : {}) } as Action).state)
      }
      const results = GAME.view(s, null).results!
      expect(results.winners).toHaveLength(n === 5 ? s.teams.filter((team) => team === s.sheet.at(-1)!.team).length : 2)
      expect(results.players.filter((player) => player.rank === 1).map((player) => player.playerId)).toEqual(results.winners)
    }
    // 120 whole games: the default five seconds are too short on a machine that runs the tests of other games beside it
  }, 60_000)

  it("met every step", () => {
    expect([...seen].sort()).toEqual(["absolute", "betrayal", "betrayal-give", "exchange", "jealousy", "law", "luck", "play", "scored", "secret", "secret-show", "wrath"])
  })
})
