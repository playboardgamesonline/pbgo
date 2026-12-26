import { describe, expect, it } from "vitest"
import { EngineError, type OptionValues, createRng } from "@pbgo/engine-kit"
import { step } from "./actions"
import { GAME } from "./game"
import { living, winnerOf } from "./machine"
import { CHARACTERS, VARIANTS } from "./roles"
import { newGame, seedOf } from "./test-utils"
import { type Action, CLIENT_ACTIONS, type State } from "./types"

/** Every character of the expansions, New Moon's variants, the buildings and the Farms, at random: the engine meets every mix a host may pick. */
function randomOptions(rand: () => number): OptionValues {
  const options: OptionValues = Object.fromEntries(CHARACTERS.map((character) => [character.key, rand() < 0.5]))
  options.village = rand() < 0.5
  options.farms = options.village === true && rand() < 0.5
  options.sheriff = rand() < 0.7
  for (const key of VARIANTS) options[key] = rand() < 0.35
  options.double = rand() < 0.5 ? "off" : rand() < 0.5 ? "small" : "great"
  return options
}

/** An action of any type, by any player, at any target: most are refused, the rest are what a player may do now. */
export function randomAction(s: State, rand: () => number): Action {
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!
  const anyone = () => pick(s.seats)
  const alive = living(s).map((seat) => s.seats[seat]!)
  const someone = () => (rand() < 0.15 ? null : pick(alive.length > 0 ? alive : s.seats))
  const type = pick(CLIENT_ACTIONS)
  const playerId = anyone()
  const at = s.timer!.endsAt - 1000
  const targets = () => Array.from({ length: Math.floor(rand() * 3) }, () => pick(alive.length > 0 ? alive : s.seats))
  const cards = [...s.middle, ...s.aside].map((card) => s.ids[card]!)
  switch (type) {
    case "steal":
    case "play":
      return { type, playerId, card: rand() < 0.3 || cards.length === 0 ? null : pick(cards), at }
    case "couple":
    case "charm":
    case "forbid":
    case "choose":
      return { type, playerId, targets: targets(), at }
    case "see":
    case "bite":
    case "model":
    case "confess":
    case "mend":
    case "shave":
    case "name":
      return { type, playerId, target: pick(alive.length > 0 ? alive : s.seats), at }
    case "potion":
      return { type, playerId, heal: rand() < 0.4, poison: rand() < 0.3 ? someone() : null, at }
    case "side":
      return { type, playerId, wolf: rand() < 0.5, at }
    case "infect":
      return { type, playerId, infect: rand() < 0.5, at }
    case "pardon":
      return { type, playerId, pardon: rand() < 0.5, at }
    case "write":
      return { type, playerId, text: rand() < 0.3 ? null : pick(["Not me!", "", "  ", "x".repeat(200), "The baker lies"]), at }
    case "sniff":
    case "shield":
    case "devour":
    case "betray":
    case "post":
    case "burn":
    case "vote":
    case "swap":
      return { type, playerId, target: someone() ?? playerId, at }
    case "lodge":
    case "shoot":
      return { type, playerId, target: someone(), at }
    default:
      return { type, playerId, at }
  }
}

function checkInvariants(s: State): void {
  expect(new Set([...s.held, ...s.duo, ...s.middle, ...s.aside]).size).toBe(s.held.length + s.duo.length + s.middle.length + s.aside.length)
  expect(s.lovers.length === 0 || s.lovers.length === 2).toBe(true)
  if (s.sheriff !== null) expect(s.alive[s.sheriff]).toBe(true)
  if (s.captain !== null) expect(s.alive[s.captain]).toBe(true)
  if (s.phase !== "over") expect(s.timer).not.toBeNull()
  if (s.phase === "over") expect(s.winner).not.toBeNull()
   else if (s.phase !== "hunter") expect(winnerOf(s)).toBeNull()
}

describe("whole games with the expansions, played with random moves", () => {
  for (const n of [8, 10, 12]) {
    it(`end with a winner at ${n} players, whatever the mix`, () => {
      for (let g = 0; g < 25; g++) {
        const rand = createRng(g * 13 + n)
        let s = newGame(n, randomOptions(rand), seedOf(g + 100))
        for (let i = 0; s.phase !== "over"; i++) {
          if (i > 20_000) throw new Error(`a game that does not end (${s.phase})`)
          let moved = false
          for (let tries = 0; tries < 30 && !moved && rand() < 0.9; tries++) {
            try {
              s = step(s, randomAction(s, rand)).state
              moved = true
            } catch (error) {
              if (!(error instanceof EngineError)) throw error
            }
          }
          if (!moved) s = step(s, { type: "timeout", playerId: "system", at: s.timer!.endsAt }).state
          checkInvariants(s)
          if (i % 7 === 0) for (const id of [...s.seats, null]) GAME.view(s, id)
        }
        expect(GAME.view(s, null).results).not.toBeNull()
      }
    }, 30_000)
  }
})
