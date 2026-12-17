import { describe, expect, it } from "vitest"
import { type OptionValues, createRng } from "@pbgo/engine-kit"
import { step } from "./actions"
import { GAME } from "./game"
import { actorsOf, isWolf, living, partnerOf, winnerOf } from "./machine"
import { newGame, seedOf } from "./test-utils"
import { NOBODY, type Action, type State } from "./types"

/** A move a player may make now, drawn at random, or `null` when the step is the clock's. */
function randomMove(s: State, rand: () => number): Action | null {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!
  const at = s.timer!.endsAt - 1000
  const alive = living(s)
  const idOf = (seat: number) => s.seats[seat]!
  const [actor] = actorsOf(s)
  switch (s.phase) {
    case "thief":
      return actor === undefined ? null : { type: "steal", playerId: idOf(actor), card: s.ids[pick(s.middle)]!, at }
    case "cupid":
      return actor === undefined ? null : { type: "couple", playerId: idOf(actor), targets: [idOf(alive[0]!), idOf(pick(alive.slice(1)))], at }
    case "seer":
      return actor === undefined ? null : { type: "see", playerId: idOf(actor), target: idOf(pick(alive.filter((seat) => seat !== actor))), at }
    case "wolves": {
      const wolf = pick(actorsOf(s))
      const prey = alive.filter((seat) => !isWolf(s, seat) && partnerOf(s, wolf) !== seat)
      return prey.length === 0 || rand() < 0.1 ? null : { type: "bite", playerId: idOf(wolf), target: idOf(pick(prey)), at }
    }
    case "witch":
      if (actor === undefined) return null
      return { type: "potion", playerId: idOf(actor), heal: s.heal && s.victim !== null && rand() < 0.3, poison: s.poison && rand() < 0.3 ? idOf(pick(alive)) : null, at }
    case "election":
    case "vote": {
      const voter = pick(alive)
      const choices = alive.filter((seat) => s.phase === "election" || (seat !== voter && partnerOf(s, voter) !== seat))
      return { type: "vote", playerId: idOf(voter), target: rand() < 0.1 || choices.length === 0 ? null : idOf(pick(choices)), at }
    }
    case "debate":
      return { type: "ready", playerId: idOf(pick(alive)), at }
    case "hunter":
      return { type: "shoot", playerId: idOf(s.shooters[0]!), target: rand() < 0.5 ? idOf(pick(alive)) : null, at }
    case "succession":
      return { type: "name", playerId: idOf(s.successor!), target: idOf(pick(alive)), at }
    case "over":
      return null
  }
}

function checkInvariants(s: State): void {
  expect(new Set([...s.held, ...s.middle]).size).toBe(s.held.length + s.middle.length)
  expect(s.lovers.length === 0 || s.lovers.length === 2).toBe(true)
  if (s.sheriff !== null) expect(s.alive[s.sheriff]).toBe(true)
  if (s.phase !== "over") expect(winnerOf(s) === null || s.phase === "hunter").toBe(true)
  if (s.phase !== "over") expect(s.timer).not.toBeNull()
  for (const target of Object.values(s.votes)) if (target !== null && target !== NOBODY) expect(s.alive[target]).toBe(true)
}

describe("whole games played with random legal moves", () => {
  for (const n of [8, 10, 12]) {
    it(`end with a winner at ${n} players`, () => {
      for (let g = 0; g < 30; g++) {
        const rand = createRng(g * 7 + n)
        const options: OptionValues = g % 3 === 0 ? { thief: false, cupid: false, littleGirl: false, witch: false, hunter: false, sheriff: false } : {}
        let s = newGame(n, options, seedOf(g))
        for (let i = 0; s.phase !== "over"; i++) {
          if (i > 3_000) throw new Error("a game that does not end")
          const move = rand() < 0.85 ? randomMove(s, rand) : null
          s = move ? step(s, move).state : step(s, { type: "timeout", playerId: "system", at: s.timer!.endsAt }).state
          checkInvariants(s)
        }
        expect(s.winner).not.toBeNull()
        expect(GAME.view(s, null).results).not.toBeNull()
      }
    })
  }
})
