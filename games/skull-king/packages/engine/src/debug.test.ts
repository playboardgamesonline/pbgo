import { leaders, playOn } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { nextToPlayOf, playableOf, stageOf, totalsOf, typeOf } from "./machine"
import { ROUNDS, roleOf } from "./scoring"
import { bidAll, handNames, layout, newState, problems, seedOf, waiting } from "./test-utils"
import type { State } from "./types"

// The debug panel and the situations of the board's sandbox (`/skull-king/preview/play?scenario=<name>`). Every command leaves a sound state, one the rules could have reached; the rigs give the player of
// the turn a card without making one up.

const COMMANDS = Object.keys(debugCommands)

/** The player of the turn and the faces of their hand. */
function turnOf(s: State): { seat: number; roles: string[] } {
  const seat = nextToPlayOf(s)
  if (seat === null || seat === undefined) throw new Error("Nobody's turn")
  return { seat, roles: s.hands[seat]!.map((card) => roleOf(typeOf(s, card), "pirate")) }
}

/** States a command may meet: a fresh deal, the middle of a round, between two rounds, a game played far, a game that is over; at two, four and eight players. */
function starts(): [string, State][] {
  const found: [string, State][] = []
  for (const n of [2, 4, 8]) {
    const fresh = newState(n, seedOf(n))
    found.push([`${n} players, a fresh deal`, fresh])
    found.push([`${n} players, a trick going on`, playOn(GAME, bidAll(fresh), n + 1)])
    const between = playOn(GAME, fresh, 1)
    found.push([`${n} players, between two rounds`, debugCommands.round!(between)])
    found.push([`${n} players, round 6`, debugCommands.round!(debugCommands.round!(debugCommands.round!(debugCommands.round!(debugCommands.round!(fresh)))))])
  }
  found.push(["a game that is over", playOn(GAME, newState(3, seedOf(9)), 10_000)])
  return found
}

describe("every command", () => {
  it("names the situations the plan lists", () => {
    expect(COMMANDS).toEqual(["turn", "bids", "trick", "round", "over", "lastRound", "extraRound", "tigressInHand", "mustFollow", "kingTakesPirate", "mermaidTakesKing", "ghostLeads"])
  })

  it("leaves a sound state from any state, and a game that is over as it is", () => {
    for (const [where, start] of starts()) {
      for (const command of COMMANDS) {
        const after = debugCommands[command]!(start)
        expect(problems(after), `${command}, from ${where}`).toEqual([])
        if (GAME.isOver(start)) expect(after, `${command} on a game that is over`).toEqual(start)
      }
    }
  }, 60_000)
})

describe("the commands that play", () => {
  it("turn: one move of the first player waited for", () => {
    const s = newState(4, seedOf(1))
    expect(waiting(debugCommands.turn!(s))).toEqual(waiting(s).slice(1))
  })

  it("bids: every bid made, the first trick waiting for its leader", () => {
    const s = debugCommands.bids!(newState(5, seedOf(2)))
    expect(stageOf(s)).toBe("play")
    expect(s.taken).toEqual([])
  })

  it("trick: the trick going on played to its end", () => {
    const s = debugCommands.trick!(debugCommands.lastRound!(newState(3, seedOf(3))))
    expect(s.taken).toHaveLength(1)
    expect(s.trick).toEqual([])
  })

  it("round: the round played to its score, the next one dealt first when one is scored", () => {
    const scored = debugCommands.round!(newState(4, seedOf(4)))
    expect(stageOf(scored)).toBe("between")
    expect(scored.sheet).toHaveLength(1)
    const next = debugCommands.round!(scored)
    expect([next.round, next.sheet.length, stageOf(next)]).toEqual([2, 2, "between"])
  })

  it("over: the game played to its end", () => {
    expect(GAME.isOver(debugCommands.over!(newState(6, seedOf(5))))).toBe(true)
  })

  it("lastRound: the bids of the tenth round, ten cards in each hand, eight at eight players", () => {
    for (const [n, cards] of [[2, 10], [5, 10], [8, 8]] as const) {
      const s = debugCommands.lastRound!(newState(n, seedOf(n)))
      expect([s.round, stageOf(s)]).toEqual([ROUNDS, "bid"])
      expect(s.hands.every((hand) => hand.length === cards), `${n} players`).toBe(true)
    }
  })

  it("extraRound: ten rounds that leave the first two seats tied for the highest total, and the extra round dealt", () => {
    for (const n of [2, 3, 8]) {
      const s = debugCommands.extraRound!(newState(n, seedOf(n + 20)))
      expect([s.round, s.sheet.length, stageOf(s)], `${n} players`).toEqual([ROUNDS + 1, ROUNDS, "bid"])
      expect(leaders(totalsOf(s), "high")).toEqual([0, 1])
      expect(GAME.isOver(s)).toBe(false)
      expect(s.hands[0]).toHaveLength(n === 8 ? 8 : 10)
    }
  })

  it("mustFollow: the player of the turn must follow the lead suit and holds cards they cannot play", () => {
    const s = debugCommands.mustFollow!(newState(4, seedOf(6)))
    const { seat } = turnOf(s)
    expect(playableOf(s, seat).length).toBeLessThan(s.hands[seat]!.length)
  })

  it("ghostLeads: at two players, the ghost has taken a trick and led the next one; nothing at three", () => {
    const s = debugCommands.ghostLeads!(newState(2, seedOf(7)))
    expect(s.trick[0]?.seat).toBeNull()
    expect(waiting(s)).toHaveLength(1)
    const three = newState(3, seedOf(7))
    expect(debugCommands.ghostLeads!(three)).toBe(three)
  })
})

describe("the rigs", () => {
  it("tigressInHand: the player of the turn is given the Tigress, the bids made first", () => {
    for (const n of [2, 4, 8]) {
      const s = debugCommands.tigressInHand!(newState(n, seedOf(n + 30)))
      expect(handNames(s, s.seats[turnOf(s).seat]!), `${n} players`).toContain("tigress")
    }
  })

  it("kingTakesPirate: a Pirate in the trick going on, no Mermaid, and the Skull King in the hand of the player of the turn", () => {
    for (const n of [2, 3, 5, 8]) {
      const s = debugCommands.kingTakesPirate!(newState(n, seedOf(n + 40)))
      const roles = s.trick.map((play) => roleOf(typeOf(s, play.card), play.as))
      expect(roles, `${n} players`).toContain("pirate")
      expect(roles).not.toContain("mermaid")
      expect(turnOf(s).roles).toContain("skull-king")
    }
  })

  it("mermaidTakesKing: the Skull King in the trick going on, and a Mermaid in the hand of the player of the turn", () => {
    for (const n of [2, 3, 5, 8]) {
      const s = debugCommands.mermaidTakesKing!(newState(n, seedOf(n + 50)))
      expect(s.trick.map((play) => roleOf(typeOf(s, play.card), play.as)), `${n} players`).toContain("skull-king")
      expect(turnOf(s).roles).toContain("mermaid")
    }
  })

  it("gives a card from another hand only for another special card, and changes nothing when the card was played this round", () => {
    // Bob holds the Tigress and Ann, whose turn it is, holds no special card: the Tigress cannot be given
    const s = layout({ hands: [["parrot-3", "map-4"], ["tigress", "chest-2"], ["map-1", "map-2"]], bids: [0, 0, 0] })
    expect(debugCommands.tigressInHand!(s)).toBe(s)
    // with an Escape in her hand, Ann gets the Tigress and Bob the Escape
    const t = layout({ hands: [["parrot-3", "escape"], ["tigress", "chest-2"], ["map-1", "map-2"]], bids: [0, 0, 0] })
    const given = debugCommands.tigressInHand!(t)
    expect(problems(given)).toEqual([])
    expect(handNames(given, "ann")).toEqual(["parrot-3", "tigress"])
    expect(handNames(given, "bob")).toEqual(["escape", "chest-2"])
  })
})
