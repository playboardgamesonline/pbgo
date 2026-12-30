import { type PlayerInfo, assertPlayers, createRng, createSaveableRng, issueIds, noteEvent, keptGoal, normalizeOptions, randomSeed, shuffle, sideSeed, type Seed } from "@pbgo/engine-kit"
import { CARDS, CATALOGUE, COLORS, COLORS_OUT_AT_TWO, type ColorKey, chosenSpecials } from "./catalogue"
import { startDeal } from "./deal"
import { close, open } from "./machine"
import { OPTIONS } from "./options"
import type { OdinStep, State } from "./types"

/** The game seats 2 to 6 players (rulebook, p. 1). */
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the game. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up (p. 1): a first player is drawn at random, at two players two colours are drawn and taken out of the game (the 2
 * player variant, which the owner chose to follow: their 18 cards are used in no deal), the card of each expansion the table chose is shuffled into the deck (their
 * rules sheets: the others are used in no deal), and the first deal is dealt. Everything comes from `seed` (drawn when
 * missing): the same seed deals the same game. A table of the wrong size, an empty id or the same id twice is refused with `INVALID_PLAYERS`.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): OdinStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const ids = issueIds(CATALOGUE.length, createRng(sideSeed(seed, IDS_STREAM)))
  const first = Math.floor(rng() * n)
  const drawn: readonly ColorKey[] = n === 2 ? shuffle(COLORS, rng).slice(0, COLORS_OUT_AT_TWO) : []
  const out = COLORS.filter((color) => drawn.includes(color))
  const specials = chosenSpecials(options)
  const inPlay = (card: number) => {
    const key = CATALOGUE[card]!
    const { color } = CARDS[key]
    return color === null ? (specials as readonly string[]).includes(key) : !out.includes(color)
  }

  const state: State = {
    options,
    seats,
    ...keptGoal(args),
    ids,
    // after the draws of the first player and of the colours out: the shuffles go on from here
    rng: rng.save(),
    starter: first,
    turn: first,
    hands: seats.map(() => []),
    middle: [],
    passes: 0,
    discard: [],
    // the cards in play wait here, set aside, until the first deal gathers them
    aside: ids.filter((_, card) => inPlay(card)),
    scores: [],
  }
  const ctx = open(state)
  if (out.length > 0) noteEvent(ctx, { kind: "out", colors: out })
  startDeal(ctx, first)
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): State {
  return setupStep(args).state
}
