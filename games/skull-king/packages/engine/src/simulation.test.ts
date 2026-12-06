import { simulate } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { cardsOf, rowPoints, stageOf, winnerOf } from "./machine"
import { ROUNDS } from "./scoring"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { modelBonus, modelPoints, modelWinner, namedTrick, newState, problems, randomAction, refusal, seedOf, viewOf, waiting } from "./test-utils"
import { SKULL_KING_ERROR_CODES, type Action, type SkullKingEvent, type State } from "./types"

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
  // the driver is the kit's (`simulate`): it plays a third of the moves for a player who is away, replays each move on a stored copy and says what is wrong whatever the game; this file checks the booklet after every move
  const run = simulate<State, Action, SkullKingEvent>(GAME, {
    state: newState(n, seed),
    seed,
    label: `${n} players, seed ${seed}`,
    away: 1 / 3,
    maxMoves: 5_000,
    randomAction,
    onMove: ({ index, at, before, after }) => {
      if (index % 37 === 0) {
        for (const action of junk(before)) {
          const code = refusal(() => step(before, action as Action))
          expect(SKULL_KING_ERROR_CODES as readonly string[], JSON.stringify(action)).toContain(code)
        }
      }
      expect(problems(after), at).toEqual([])
      checkMove(before, after, seen)
      for (const viewer of [...after.seats, null]) {
        const json = JSON.stringify(viewOf(after, viewer))
        const hidden = [...after.seats.flatMap((id, seat) => (id === viewer ? [] : after.hands[seat]!)), ...after.deck, ...after.ghost]
        expect(hidden.filter((id) => json.includes(String(id))), `what ${String(viewer)} sees`).toEqual([])
      }
    },
  })
  expect(run.problems).toEqual([])
  return run.state
}

describe("whole games, played at random by the rules", () => {
  it(`end after ten rounds at every table from ${MIN_PLAYERS} to ${MAX_PLAYERS} players, every move checked against the booklet`, () => {
    const seen: Seen = {}
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      for (let game = 0; game < 6; game++) {
        const s = playGame(n, seedOf(n * 10 + game + 300), seen)
        expect(stageOf(s)).toBe("over")
        expect(s.sheet.length).toBeGreaterThanOrEqual(ROUNDS)
      }
    }
    for (const what of CASES) expect(seen[what] ?? 0, `the games met: ${what}`).toBeGreaterThan(0)
  }, 120_000)
})

describe("whole games on the server's clock", () => {
  it("plays every table size to the end: a round that ends rests, and the clock deals the next one", () => {
    let rests = 0
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      const wrong: string[] = []
      const run = simulate<State, Action, SkullKingEvent>(GAME, {
        state: newState(n, seedOf(700 + n)),
        seed: 700 + n,
        label: `${n} players on the clock`,
        away: 1 / 4,
        clock: { start: 1_700_000_000_000, perMove: 1500 },
        randomAction: randomAction,
        onMove: (move) => {
          for (const problem of problems(move.after)) wrong.push(`${move.at}: ${problem}`)
          // a round is never dealt by a player once the clock runs: only the clock ends the rest
          if (move.how !== "deadline" && move.action?.type === "deal") wrong.push(`${move.at}: a player dealt a round on the clock`)
        },
      })
      expect(run.problems).toEqual([])
      expect(wrong.slice(0, 3)).toEqual([])
      expect(run.over).toBe(true)
      rests += run.deadlines
    }
    expect(rests).toBeGreaterThan(0)
  }, 120_000)
})
