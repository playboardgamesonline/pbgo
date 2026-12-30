import { type PlayerInfo, assertPlayers, createSaveableRng, keptGoal, normalizeOptions, openSubmissions, randomSeed, sideSeed, type Seed } from "@pbgo/engine-kit"
import { close, open } from "./machine"
import { OPTIONS } from "./options"
import { dealRound } from "./round"
import type { SkullKingStep, State } from "./types"

/** The fewest players a table seats: two, with Graybeard's ghost playing a third hand (p. 15). */
export const MIN_PLAYERS = 2

/** The most players a table seats: the box's eight (p. 5). */
export const MAX_PLAYERS = 8

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up: the first dealer is drawn (reading 1) and deals round 1. Everything comes from `seed` (drawn when missing): the same seed and the same options deal the
 * same game. The log opens with the round.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): SkullKingStep {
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
    hands: seats.map(() => []),
    ghost: [],
    deck: [],
    bids: openSubmissions(seats),
    trick: [],
    taken: [],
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
