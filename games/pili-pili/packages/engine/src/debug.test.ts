import { describe, expect, it } from "vitest"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { MISSIONS, MISSION_KEYS } from "./missions"
import { totalsOf } from "./machine"
import { handNames, newState, problems, seedOf, waiting } from "./test-utils"

// The debug commands (`GAME.debug`) and the situations of the sandbox: each leaves a state the rules could have reached, and a game that is over as it is.

const KINDS: Record<string, string | null> = {
  passOne: "pass",
  passTwo: "pass",
  passThree: "pass",
  passHand: "pass-hand",
  noBetOne: "no-bet",
  noBetZero: "no-bet",
  forehead: "forehead",
  oneMoreCard: "one-more",
  faceUp: "face-up",
  betKept: "bet-kept",
  together: "together",
  reversed: "reversed",
  threeSeconds: "three-seconds",
  firstAndLast: "first-last",
  blind: "blind",
  noCopy: "no-copy",
  partner: "partner",
  highestOrLowest: "high-low",
  hotNumbers: "hot",
  swap: "swap",
  noMission: null,
}

describe("the scenarios of the missions", () => {
  it.each(Object.entries(KINDS))("%s deals the round again with its mission", (name, kind) => {
    const s = debugCommands[name]!(newState(4, seedOf(1)))
    expect(s.round).toBe(1)
    expect(s.stage).toBe("bet")
    expect(s.mission === null ? null : MISSIONS[MISSION_KEYS[s.mission]!].kind).toBe(kind)
    expect(problems(s)).toEqual([])
    // and the round goes on to its score
    const round = debugCommands.round!(s)
    expect(round.sheet).toHaveLength(1)
    expect(problems(round)).toEqual([])
  })

  it("deal the next round between two rounds", () => {
    const scored = debugCommands.round!(newState(3, seedOf(2)))
    const s = debugCommands.blind!(scored)
    expect(s.round).toBe(2)
    expect(s.look).toBe(true)
  })
})

describe("the other commands", () => {
  it("make the bets, play a trick, a round, the game", () => {
    const s = newState(5, seedOf(3), { missions: "none" })
    expect(debugCommands.bets!(s).stage).toBe("play")
    expect(debugCommands.trick!(s).taken).toHaveLength(1)
    expect(debugCommands.round!(s).stage).toBe("scored")
    const end = debugCommands.over!(s)
    expect(GAME.isOver(end)).toBe(true)
    expect(debugCommands.blind!(end)).toBe(end)
  })

  it("play on to a round where a player has 4 Pilis", () => {
    const s = debugCommands.closeToEnd!(newState(3, seedOf(4)))
    expect(Math.max(...totalsOf(s))).toBeGreaterThanOrEqual(4)
    expect(s.stage).toBe("bet")
  })

  it("give the Joker to the player who bets next", () => {
    for (let i = 0; i < 5; i++) {
      const s = debugCommands.jokerInHand!(newState(3, seedOf(i)))
      expect(handNames(s, waiting(s)[0]!)).toContain("joker")
      expect(problems(s)).toEqual([])
    }
  })

  it("plays one move with `turn`", () => {
    const s = newState(3, seedOf(5))
    expect(debugCommands.turn!(s).bets.filter((bet) => bet !== null)).toHaveLength(1)
  })
})
