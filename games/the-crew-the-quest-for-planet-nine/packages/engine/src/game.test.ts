import { engineTextKeys, isSharedErrorCode, setupOf, stepOf } from "@pbgo/engine-kit"
import { reorderKeys, thrownErrorCodes } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { MISSION, OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { newState, players, playUntil, seedOf, viewOf, waiting } from "./test-utils"
import { CLIENT_ACTIONS, CREW_ERROR_CODES, type State } from "./types"

/** A copy of `value` that cannot be changed: a step that wrote into the state it was given would throw. */
function frozen<T>(value: T): T {
  const copy = structuredClone(value)
  const freeze = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return
    Object.freeze(node)
    for (const child of Object.values(node)) freeze(child)
  }
  freeze(copy)
  return copy
}

/** Plays for whoever the game waits for, `moves` times or until it waits for nobody. */
function playMoves(state: State, moves: number, check: (before: State, who: string) => void = () => {}): State {
  let s = state
  for (let i = 0; i < moves; i++) {
    const [who] = waiting(s)
    if (who === undefined) break
    check(s, who)
    s = autoPlayFor(s, who)
  }
  return s
}

describe("the definition", () => {
  it("names the game, its table, its actions and its one option, the mission", () => {
    expect(GAME.id).toBe("the-crew-the-quest-for-planet-nine")
    expect(GAME.name).toBe("The Crew: The Quest for Planet Nine")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([MIN_PLAYERS, MAX_PLAYERS])
    expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([2, 5])
    expect(GAME.clientActions).toEqual(CLIENT_ACTIONS)
    expect(GAME.options).toEqual(OPTIONS)
    expect(Object.keys(GAME.options)).toEqual([MISSION])
  })

  it("names the words of its option and of its score lines by key: they are the game's Sanity's", () => {
    expect(GAME.scoreLines).toEqual(["attempts", "distress"])
    expect(engineTextKeys(GAME)).toEqual({ required: ["option.mission.label", "score.attempts", "score.distress"], optional: ["option.mission.help"] })
  })

  it("refuses with the codes of its list only, each listed once, its own being the seven the binding words", () => {
    expect(new Set(CREW_ERROR_CODES).size).toBe(CREW_ERROR_CODES.length)
    const { codes, dynamic } = thrownErrorCodes(new URL(".", import.meta.url))
    expect(dynamic).toEqual([])
    for (const code of codes.keys()) expect(CREW_ERROR_CODES as readonly string[], code).toContain(code)
    expect(CREW_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual([
      "MUST_FOLLOW_SUIT",
      "CANNOT_COMMUNICATE",
      "RADIO_USED",
      "RADIO_DISRUPTED",
      "RADIO_SILENCED",
      "UNEVEN_DISTRIBUTION",
      "ROCKET_NOT_PASSED",
    ])
  })
})

describe("the hooks agree", () => {
  it("sets up with setupStep what setup gives, and says the deal of the first attempt", () => {
    const args = { players: players(4), options: { [MISSION]: 8 }, seed: 12 }
    const opened = setupOf(GAME, args)
    expect(opened.state).toEqual(GAME.setup(args))
    expect(opened.events.map((entry) => entry.event.kind)).toEqual(["attempt"])
  })

  it("plays with apply what step gives, and plays for an absent player with autoPlayStep what autoPlayFor gives", () => {
    for (const n of [2, 3, 5])
      playMoves(newState(n, seedOf(n), 4), 60, (s, who) => {
        const stepped = autoPlayStep(s, who)
        expect(stepped.state).toEqual(autoPlayFor(s, who))
        const action = { type: "seatJarvis" as const, playerId: who, after: "commander" as const }
        if (s.phase === "seat") expect(GAME.apply(s, action)).toEqual(stepOf(GAME, s, action).state)
      })
  })

  it("plays the same once jsonb has reordered the keys of the state", () => {
    playMoves(newState(5, seedOf(3), 10), 80, (s, who) => {
      expect(autoPlayFor(reorderKeys(s), who)).toEqual(autoPlayFor(s, who))
      expect(viewOf(reorderKeys(s), who)).toEqual(viewOf(s, who))
      expect(GAME.waitingFor!(reorderKeys(s))).toEqual(GAME.waitingFor!(s))
    })
  })

  it("never writes into the state it is given: a frozen state plays as well", () => {
    playMoves(newState(2, seedOf(7), 7), 40, (s, who) => {
      const ice = frozen(s)
      expect(autoPlayFor(ice, who)).toEqual(autoPlayFor(s, who))
      expect(viewOf(ice, who)).toEqual(viewOf(s, who))
    })
  })
})

describe("progress", () => {
  it("goes from 0 to 100 with the tasks fulfilled, starts again from 0 with a new attempt, and is 100 once the mission is completed", () => {
    for (const n of [3, 4]) {
      let s = newState(n, seedOf(n), 2)
      expect(GAME.progress!(s)).toBe(0)
      let before = 0
      let attempt = s.attempt
      s = playMoves(s, 2_000, (state) => {
        const now = GAME.progress!(state)
        if (state.attempt === attempt) expect(now).toBeGreaterThanOrEqual(before)
        else expect(now).toBe(0)
        expect(now).toBeLessThan(100)
        before = now
        attempt = state.attempt
      })
      expect(GAME.isOver(s)).toBe(true)
      expect(GAME.progress!(s)).toBe(100)
    }
  })

  it("counts the tricks played in a mission with no task card", () => {
    const s = playUntil(newState(4, seedOf(1), 13), (state) => state.tricks.length === 5 || verdictOf(state) !== null)
    if (verdictOf(s) === null) expect(GAME.progress!(s)).toBe(50)
  })
})
