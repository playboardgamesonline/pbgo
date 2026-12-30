import { type PlayerInfo, assertPlayers, createSaveableRng, keptGoal, normalizeOptions, randomSeed, sideSeed, type Seed } from "@pbgo/engine-kit"
import { close, open } from "./machine"
import { OPTIONS } from "./options"
import { dealRound } from "./round"
import type { PiliPiliStep, State } from "./types"

/** The fewest players a table seats (p. 1). */
export const MIN_PLAYERS = 2

/** The most players a table seats (p. 1): eight hands of seven cards are the 56 cards of the deck. */
export const MAX_PLAYERS = 8

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up: the first dealer is drawn (reading "The first dealer"), the Mission pile is shuffled and round 1 is dealt. Everything comes from `seed` (drawn when
 * missing): the same seed and the same options deal the same game. The log opens with the round.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): PiliPiliStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: seats.length })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))
  const dealer = Math.floor(rng() * seats.length)
  const state: State = {
    options,
    seats,
    ...keptGoal(args),
    ids: [],
    rng: rng.save(),
    idsRng: idsRng.save(),
    round: 0,
    dealer,
    missions: [],
    mission: null,
    stage: "bet",
    look: false,
    hands: seats.map(() => []),
    deck: [],
    bets: seats.map(() => null),
    passes: {},
    partners: {},
    together: {},
    trick: [],
    taken: [],
    swapWith: null,
    gives: {},
    sheet: [],
  }
  const ctx = open(state)
  dealRound(ctx, 1, dealer)
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): State {
  return setupStep(args).state
}
