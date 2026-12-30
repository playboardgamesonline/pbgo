import { type PlayerInfo, assertPlayers, createSaveableRng, issueIds, keptGoal, normalizeOptions, randomSeed, sideSeed, type Seed } from "@pbgo/engine-kit"
import { CATALOGUE } from "./catalogue"
import { close, open } from "./machine"
import { OPTIONS } from "./options"
import { startRound } from "./round"
import type { DnupStep, State } from "./types"

/** The rulebook seats 2 to 5 players (p. 1), two with rules of their own (p. 2). */
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 5

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up: the cards of the table are dealt for round 1 and the player who holds the star card begins. Everything
 * comes from `seed` (drawn when missing): the same seed deals the same game. The log opens with the round.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): DnupStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))
  const ids = issueIds(CATALOGUE.length, idsRng)

  const state: State = {
    options,
    seats,
    ...keptGoal(args),
    ids,
    turned: CATALOGUE.map(() => false),
    rng: rng.save(),
    idsRng: idsRng.save(),
    round: 0,
    hands: seats.map(() => []),
    areas: seats.map(() => []),
    discard: [],
    turn: { seat: 0, area: 0 },
    finishers: [],
    won: seats.map(() => 0),
  }
  const ctx = open(state)
  startRound(ctx)
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed; goal?: number }): State {
  return setupStep(args).state
}
