import { createRng, playFor } from "@pbgo/engine-kit"
import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { cardsOf, rowPoints, stageOf, winnerOf } from "./machine"
import { ROUNDS } from "./scoring"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { modelBonus, modelPoints, modelWinner, namedTrick, newState, problems, randomAction, refusal, seedOf, viewOf, waiting } from "./test-utils"
import { SKULL_KING_ERROR_CODES, type Action, type State } from "./types"

// Whole games, played at random by the rules, checked after every move against the invariants of a state (`problems`) and against a small model of the booklet written from the names of the faces
// (`modelWinner`, `modelBonus`, `modelPoints` of test-utils.ts): who wins each trick, what each round is worth. Some players are away a third of the time, and the takeover plays for them.

/** The cases the games must meet, so that the simulation is known to have checked them. */
type Seen = Record<string, number>

const CASES = [
  "mermaid takes the Skull King",
  "Skull King takes a Pirate",
  "a trick of escapes only",
  "a character card after an escape lead",
  "the Tigress as a Pirate",
  "the Tigress as an Escape",
  "a suit followed when it had to be",
  "a bid of 0 made",
  "a bid of 0 missed",
  "a bid made",
  "a bid missed",
  "a bonus scored",
  "a bonus lost on a missed bid",
  "Graybeard's ghost takes a trick",
  "a tie after the tenth round",
] as const

/** Junk a client could send: every one of them is refused with a code of the game's list, and changes nothing. */
function junk(s: State): unknown[] {
  const [who] = waiting(s)
  const someone = who ?? s.seats[0]!
  return [
    null,
    "play",
    {},
    { type: "fly", playerId: someone },
    { type: "bid", playerId: someone, amount: "three" },
    { type: "bid", playerId: someone, amount: -1 },
    { type: "bid", playerId: someone },
    { type: "bid", playerId: "zed", amount: 0 },
    { type: "play", playerId: someone, card: -1 },
    { type: "play", playerId: someone, card: "parrot-1" },
    { type: "play", playerId: someone },
    { type: "play", playerId: "zed", card: s.hands[0]![0] ?? 0 },
    { type: "deal", playerId: "zed" },
    { type: "deal" },
  ]
}

function note(seen: Seen, what: string) {
  seen[what] = (seen[what] ?? 0) + 1
}

type Named = ReturnType<typeof namedTrick>[number]
const isEscape = (card: Named) => card.key === "escape" || (card.key === "tigress" && card.as !== "pirate")
const isCharacterCard = (card: Named) => card.key === "skull-king" || /^(pirate|mermaid)-/.test(card.key) || (card.key === "tigress" && card.as === "pirate")

/** Checks a move: each trick it took against the model, the round it scored against the model. */
function checkMove(before: State, after: State, seen: Seen) {
  const fresh = after.round === before.round ? after.taken.slice(before.taken.length) : []
  for (const trick of fresh) {
    const named = namedTrick(after, trick)
    const engine = trick.indexOf(winnerOf(after, trick))
    expect(engine, `the winner of ${named.map((card) => card.key).join(", ")}`).toBe(modelWinner(named))
    const winner = named[engine]!.key
    if (winner.startsWith("mermaid-") && named.some((card) => card.key === "skull-king")) note(seen, "mermaid takes the Skull King")
    if (winner === "skull-king" && named.some((card) => card.key.startsWith("pirate-"))) note(seen, "Skull King takes a Pirate")
    if (trick[engine]!.seat === null) note(seen, "Graybeard's ghost takes a trick")
    if (named.every(isEscape)) note(seen, "a trick of escapes only")
    const lead = named.findIndex((card) => !isEscape(card))
    if (lead > 0 && isCharacterCard(named[lead]!)) note(seen, "a character card after an escape lead")
    for (const card of named) if (card.key === "tigress") note(seen, card.as === "pirate" ? "the Tigress as a Pirate" : "the Tigress as an Escape")
    const suit = lead >= 0 && !isCharacterCard(named[lead]!) ? named[lead]!.key.slice(0, named[lead]!.key.lastIndexOf("-")) : null
    if (suit !== null && named.slice(lead + 1).some((card) => card.key.startsWith(`${suit}-`))) note(seen, "a suit followed when it had to be")
  }
  if (after.sheet.length > before.sheet.length) {
    if (after.sheet.length >= ROUNDS && !GAME.isOver(after)) note(seen, "a tie after the tenth round")
    const row = after.sheet.at(-1)!
    const cards = cardsOf(after)
    const tricks = after.seats.map(() => 0)
    const bonus = after.seats.map(() => 0)
    for (const trick of after.taken) {
      const named = namedTrick(after, trick)
      const seat = trick[modelWinner(named)]!.seat
      if (seat === null) continue
      tricks[seat] = tricks[seat]! + 1
      bonus[seat] = bonus[seat]! + modelBonus(named)
    }
    expect(row.tricks).toEqual(tricks)
    const points = rowPoints(after, row, after.sheet.length - 1)
    after.seats.forEach((id, seat) => {
      const bid = row.bids[seat]!
      expect(bid).toBe(after.bids[id])
      expect(points[seat], `the points of seat ${seat}`).toBe(modelPoints(bid, tricks[seat]!, cards, bonus[seat]!))
      if (bid === tricks[seat] && bonus[seat]! > 0) note(seen, "a bonus scored")
      if (bid !== tricks[seat] && bonus[seat]! > 0) note(seen, "a bonus lost on a missed bid")
      const made = bid === tricks[seat]
      note(seen, bid === 0 ? (made ? "a bid of 0 made" : "a bid of 0 missed") : made ? "a bid made" : "a bid missed")
    })
  }
}

/** One whole game: random legal moves, a player away a third of the time, checks after every move. Gives the final state. */
function playGame(n: number, seed: number, seen: Seen): State {
  const rng = createRng(seed)
  let s = newState(n, seed)
  for (let moves = 0; !GAME.isOver(s); moves++) {
    if (moves > 5_000) throw new Error("A game does not end")
    deepFreeze(s)
    if (moves % 37 === 0) {
      for (const action of junk(s)) {
        const code = refusal(() => step(s, action as Action))
        expect(SKULL_KING_ERROR_CODES as readonly string[], JSON.stringify(action)).toContain(code)
      }
    }
    const who = waiting(s)
    expect(who.length, "a game that is not over waits for somebody").toBeGreaterThan(0)
    let next: State
    if (rng() < 1 / 3) {
      next = playFor(GAME, s, who[Math.floor(rng() * who.length)]!)
    } else {
      const action = randomAction(s, rng)
      next = step(s, action).state
      // a stored copy of the state, its keys reordered by jsonb, replays the move the same
      expect(step(reorderKeys(s), action).state).toEqual(next)
    }
    expect(problems(next), `${n} players, seed ${seed}, move ${moves}`).toEqual([])
    checkMove(s, next, seen)
    for (const viewer of [...next.seats, null]) {
      const json = JSON.stringify(viewOf(next, viewer))
      const hidden = [...next.seats.flatMap((id, seat) => (id === viewer ? [] : next.hands[seat]!)), ...next.deck, ...next.ghost]
      expect(hidden.filter((id) => json.includes(String(id))), `what ${String(viewer)} sees`).toEqual([])
    }
    s = next
  }
  return s
}

describe("whole games, played at random by the rules", () => {
  it(`end after ten rounds at every table from ${MIN_PLAYERS} to ${MAX_PLAYERS} players, every move checked against the booklet`, () => {
    const seen: Seen = {}
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      for (let game = 0; game < 5; game++) {
        const s = playGame(n, seedOf(n * 10 + game), seen)
        expect(stageOf(s)).toBe("over")
        expect(s.sheet.length).toBeGreaterThanOrEqual(ROUNDS)
      }
    }
    for (const what of CASES) expect(seen[what] ?? 0, `the games met: ${what}`).toBeGreaterThan(0)
  }, 120_000)
})
