import { defaultOptions, engineTextKeys, isSharedErrorCode, playOn, progressOf } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { COLORS } from "./catalogue"
import { GAME } from "./game"
import { CLIENT_ACTIONS, HANABI_ERROR_CODES } from "./types"
import { layout, newState, seedOf, turnOf } from "./test-utils"

describe("the definition", () => {
  it("is Hanabi, for 2 to 5 players, with the notes of the cards in view, on by default (the reading validated for p. 3), and the three expansions of Grands Feux, off", () => {
    expect([GAME.id, GAME.name, GAME.minPlayers, GAME.maxPlayers]).toEqual(["hanabi", "Hanabi", 2, 5])
    expect(GAME.options).toEqual({
      "clue-notes": { type: "boolean", defaultValue: true },
      "hanabi-avalanche-of-colors": { type: "boolean", group: "extension", defaultValue: false },
      "hanabi-black-powder": { type: "boolean", group: "extension", defaultValue: false },
      "hanabi-5-flamboyants": { type: "boolean", group: "extension", defaultValue: false },
    })
    expect(defaultOptions(GAME.options)).toEqual({ "clue-notes": true, "hanabi-avalanche-of-colors": false, "hanabi-black-powder": false, "hanabi-5-flamboyants": false })
    // a helper of the lobby carries an option only under a key of lowercase words joined by dashes
    expect(Object.keys(GAME.options).every((key) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key))).toBe(true)
  })

  it("lets a client send the actions of a turn, the two moves of a hand and the choice of a bonus tile, typed against the union", () => {
    expect([...GAME.clientActions]).toEqual([...CLIENT_ACTIONS])
    expect(GAME.clientActions).toEqual(["clue", "discard", "play", "move", "shift", "bonus"])
  })

  it("names no word of its own: the option and a line of score for each firework are keys, their words the game's in its Sanity", () => {
    expect(GAME.scoreLines).toEqual([...COLORS])
    const options = ["clue-notes", "hanabi-avalanche-of-colors", "hanabi-black-powder", "hanabi-5-flamboyants"]
    expect(engineTextKeys(GAME)).toEqual({ required: [...options.map((key) => `option.${key}.label`), ...COLORS.map((color) => `score.${color}`)], optional: options.map((key) => `option.${key}.help`) })
  })

  it("refuses with the shared codes and with two of its own, the empty lid and the full lid, each listed once", () => {
    expect(new Set(HANABI_ERROR_CODES).size).toBe(HANABI_ERROR_CODES.length)
    expect(HANABI_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual(["NO_CLUE_TOKEN", "CLUE_TOKENS_FULL"])
  })

  it("says what each move did: `step` gives the state `apply` gives", () => {
    const s = newState(3, seedOf(4))
    const action = { type: "play", playerId: turnOf(s), card: s.hands[s.turn]![2]!.id } as const
    expect(step(s, action).state).toEqual(GAME.apply(s, action))
    expect(GAME.step!(s, action)).toEqual(step(s, action))
  })

  it("opens the log with who plays first", () => {
    const opened = GAME.setupStep!({ players: [{ id: "ana", nickname: "Ana" }, { id: "bob", nickname: "Bob" }], options: {}, seed: seedOf(1) })
    expect(opened.state).toEqual(GAME.setup({ players: [{ id: "ana", nickname: "Ana" }, { id: "bob", nickname: "Bob" }], options: {}, seed: seedOf(1) }))
    expect(opened.events.map((entry) => entry.event.kind)).toEqual(["start"])
  })
})

describe("progress", () => {
  it("is 0 at the deal, grows with the draw pile drawn, and the kit gives 100 once the game is over", () => {
    let s = newState(4, seedOf(3))
    expect(GAME.progress!(s)).toBe(0)
    let last = 0
    for (let i = 0; i < 400 && !GAME.isOver(s); i++) {
      s = playOn(GAME, s, 1)
      const now = GAME.progress!(s)
      expect(now).toBeGreaterThanOrEqual(last)
      expect(now).toBeLessThanOrEqual(100)
      last = now
    }
    expect(progressOf(GAME, s)).toBe(100)
  })

  it("is 100 once the last round is played, the turns of the last round counted as cards", () => {
    const s = layout({ players: 2, turn: "ana", rest: "away", turnsLeft: 1, clues: 4 })
    expect(GAME.progress!(s)).toBeCloseTo((100 * (40 + 1)) / 42)
    const over = GAME.apply(s, { type: "discard", playerId: "ana", card: s.hands[0]![0]!.id })
    expect(GAME.progress!(over)).toBe(100)
  })

  it("is the same once jsonb has reordered the keys of the state", () => {
    const s = playOn(GAME, newState(5, seedOf(6)), 12)
    expect(GAME.progress!(reorderKeys(s))).toBe(GAME.progress!(s))
  })
})
