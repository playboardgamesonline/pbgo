import { type OptionValues, type Rng, createRng, isEngineError, keyOfId } from "@pbgo/engine-kit"
import { simulate } from "@pbgo/engine-kit/testing"
import { afterEach, describe, expect, it, vi } from "vitest"
import { COLORS, partsOf, ratingOf } from "./catalogue"
import { GAME } from "./game"
import { tableCatalogue, topScore } from "./machine"
import { colorsInPlay, playsAvalanche } from "./options"
import { results } from "./results"
import type { Action, HanabiEvent, State } from "./types"
import { HANABI_ERROR_CODES } from "./types"
import { knowingAction, problems, randomAction, seedOf, waiting } from "./test-utils"

afterEach(() => vi.restoreAllMocks())

/**
 * The score written again from the names of the faces on the fireworks (2019 rulebook, p. 6): the highest value of each, 0 for a colour with none; the black
 * one a point off for each value it lacks, its lowest card being how far it got (Grands Feux, p. 10); never under 0.
 */
function scoreFromFaces(s: State): number {
  const values = (color: (typeof COLORS)[number]) => (s.fireworks[COLORS.indexOf(color)] ?? []).map((id) => partsOf(keyOfId(s.ids, tableCatalogue(s), id)).value)
  const total = colorsInPlay(s.options).reduce((sum, color) => sum + (color === "black" ? 1 - Math.min(6, ...values(color)) : Math.max(0, ...values(color))), 0)
  return Math.max(0, total)
}

/** The expansions of the `game`th game: none, each alone, and the three together. */
function expansionsOf(game: number): OptionValues {
  const all: OptionValues[] = [{}, { "hanabi-avalanche-of-colors": true }, { "hanabi-black-powder": true }, { "hanabi-5-flamboyants": true }, { "hanabi-avalanche-of-colors": true, "hanabi-black-powder": true, "hanabi-5-flamboyants": true }]
  return all[game % all.length]!
}

/** Actions a client could send that are no move of the game, in the fields the actions of the game have. */
function junkFor(s: State, rng: Rng): Record<string, unknown>[] {
  const seat = Math.floor(rng() * s.seats.length)
  const someone = s.seats[seat]!
  const own = s.hands[seat]![0]!.id
  const mover = s.seats[s.turn]!
  const other = s.seats[(s.turn + 1) % s.seats.length]!
  return [
    { type: "move", playerId: someone, card: s.deck[0] ?? -1, position: 0 },
    { type: "move", playerId: someone, card: own, position: 9 },
    { type: "move", playerId: someone, card: own, position: "first" },
    { type: "shift", playerId: someone, card: own, shifted: "yes" },
    { type: "shift", playerId: "stranger", card: own, shifted: true },
    { type: "play", playerId: someone, card: "1" },
    { type: "discard", playerId: someone, card: -1 },
    { type: "play", playerId: "stranger", card: s.hands[0]![0]!.id },
    { type: "pass", playerId: someone },
    { type: "discard", playerId: someone, card: s.deck[0] ?? 0 },
    { type: "clue", playerId: mover, target: mover, color: "red" },
    { type: "clue", playerId: mover, target: "stranger", value: 1 },
    { type: "clue", playerId: mover, target: other, color: "multi" },
    { type: "clue", playerId: mover, target: other, value: "3" },
    { type: "clue", playerId: mover, target: other, color: "red", value: 3 },
    { type: "clue", playerId: mover, target: other },
    { type: "clue", playerId: mover, target: null, color: "red" },
    { type: "clue", playerId: mover, target: other, color: "black" },
    { type: "bonus", playerId: mover, card: -1 },
    { type: "bonus", playerId: mover, target: other, color: "multi" },
  ]
}

type Seen = { endings: Set<string>; lastRounds: number; mistakesLost: number; won: Set<string>; tiles: Set<string> }

/** A move of a hand out of turn (p. 7): a player of the table, whoever's turn it is, moves a card of their hand or shifts one. */
function rearrangement(s: State, rng: Rng): Action {
  const seat = Math.floor(rng() * s.seats.length)
  const hand = s.hands[seat]!
  const card = hand[Math.floor(rng() * hand.length)]!.id
  const playerId = s.seats[seat]!
  return rng() < 0.5 ? { type: "move", playerId, card, position: Math.floor(rng() * hand.length) } : { type: "shift", playerId, card, shifted: rng() < 0.5 }
}

/** No move of the game is accepted from the junk a client could send, and each is refused with a code of the game. */
function refusesJunk(s: State, rng: Rng): void {
  for (const junk of junkFor(s, rng)) {
    try {
      GAME.apply(s, junk as Action)
      throw new Error(`accepted ${JSON.stringify(junk)}`)
    } catch (error) {
      expect(isEngineError(error), String(error)).toBe(true)
      expect(HANABI_ERROR_CODES as readonly string[]).toContain((error as { code: string }).code)
    }
  }
}

/**
 * Plays one whole game with the kit's `simulate`: at each move, the player of the turn plays a random legal action of a turn, or is played for when the game has players away, and now and then a player rearranges their hand out of turn. After every move the
 * state is sound, and the end is the booklet's. What holds whatever the game (no write into the state, a stored copy plays the same, the game ends) is the kit's.
 */
function playGame(n: number, game: number, seen: Seen): void {
  const junk = createRng(seedOf(game) + n + 500)
  // a quarter of the games are played with the notes of the cards off: the rules are the same
  const options: OptionValues = { ...(game % 4 === 1 ? { "clue-notes": false } : {}), ...expansionsOf(game) }
  const start: State = GAME.setup({ players: Array.from({ length: n }, (_, i) => ({ id: `seat-${i}-${"x".repeat(i)}`, nickname: `Player ${i}` })), options, seed: seedOf(game + 100) })
  const choose = game % 3 === 0 ? randomAction : knowingAction
  let lastRoundTurns: number | null = null
  expect(problems(start)).toEqual([])
  refusesJunk(start, junk)
  const run = simulate<State, Action, HanabiEvent>(GAME, {
    state: start,
    seed: seedOf(game) + n,
    label: `${n} players, game ${game}`,
    maxMoves: 400,
    away: game % 2 === 1 ? 0.17 : 0,
    randomAction: (s, rng) => (rng() < 0.23 ? rearrangement(s, rng) : choose(s, rng)),
    onMove: ({ at, before, action, after, events }) => {
      expect(problems(after), at).toEqual([])
      if (action && (action.type === "move" || action.type === "shift")) {
        // the order of a hand: no turn passes, no token moves, nothing is said in the log (the reading validated for the order of a hand)
        const seat = before.seats.indexOf(action.playerId)
        expect(events, at).toEqual([])
        expect(waiting(after), at).toEqual(waiting(before))
        expect([after.clues, after.mistakes, after.deck, after.turnsLeft], at).toEqual([before.clues, before.mistakes, before.deck, before.turnsLeft])
        expect(after.hands[seat]!.map((held) => held.id).sort(), at).toEqual(before.hands[seat]!.map((held) => held.id).sort())
        return
      }
      const kinds = events.map((event) => event.kind)
      // a turn that turned a bonus tile asking a choice goes on with the choice: it is one turn of the last round
      if (lastRoundTurns !== null && (after.turn !== before.turn || GAME.isOver(after))) lastRoundTurns += 1
      if (kinds.includes("lastRound")) {
        expect(lastRoundTurns, "the last card is drawn once").toBeNull()
        expect(after.deck).toEqual([])
        lastRoundTurns = 0
        seen.lastRounds += 1
      }
      expect(kinds.includes("end"), "an end is said when, and only when, the game ends").toBe(GAME.isOver(after))
      for (const event of events) if (event.kind === "tile") seen.tiles.add(event.tile)
      if (!GAME.isOver(after)) refusesJunk(after, junk)
    },
  })
  expect(run.problems).toEqual([])
  expect(run.over).toBe(true)
  const s = run.state

  // the end the booklet says (p. 6): the third red token, the five fireworks, or the last round played by every player once, the drawer last
  const ended = results(s)!
  seen.endings.add(ended.ending)
  const fireworks = scoreFromFaces(s)
  if (s.mistakes === 3) {
    seen.mistakesLost += 1
    expect(ended).toMatchObject({ ending: "mistakes", coop: "lost", score: 0, rating: null, winners: [] })
  } else if (fireworks === topScore(s.options) && (!colorsInPlay(s.options).includes("black") || ended.ending === "fireworks")) {
    expect(ended).toMatchObject({ ending: "fireworks", coop: "won", score: topScore(s.options), rating: playsAvalanche(s.options) ? "divine" : "legendary" })
    seen.won.add(JSON.stringify(expansionsOf(game)))
  } else {
    expect(ended.ending).toBe("lastRound")
    expect(lastRoundTurns, "every player plays once in the last round").toBe(n)
    expect(ended).toMatchObject({ coop: "won", score: fireworks, rating: ratingOf(fireworks, playsAvalanche(s.options)), winners: s.seats })
  }
  for (const row of ended.players) expect([row.rank, row.total]).toEqual([1, ended.score])
}

describe("whole games (2019 rulebook, pp. 2–6)", () => {
  it("play to their end at every table size, with random moves and players away, and end as the booklet says", () => {
    const random = vi.spyOn(Math, "random")
    const seen: Seen = { endings: new Set(), lastRounds: 0, mistakesLost: 0, won: new Set(), tiles: new Set() }
    for (let n = 2; n <= 5; n++) for (let game = 0; game < 20; game++) playGame(n, game, seen)
    expect(random).not.toHaveBeenCalled()
    // the random players lose to their mistakes, the players who see their cards reach the last round, and some of them complete the five fireworks
    expect([...seen.endings].sort()).toEqual(["fireworks", "lastRound", "mistakes"])
    expect(seen.mistakesLost).toBeGreaterThan(0)
    expect(seen.lastRounds).toBeGreaterThan(0)
    // every bonus tile of 5 Flamboyants was turned in some game
    expect([...seen.tiles].sort()).toEqual(["colorClue", "extraClue", "numberClue", "recycle", "repair", "secondChance"])
  }, 120_000)
})
