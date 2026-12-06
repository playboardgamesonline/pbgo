import { type PlayerInfo, assertPlayers, createSaveableRng, normalizeOptions, randomSeed, sideSeed } from "@pbgo/engine-kit"
import { dealAttempt } from "./attempt"
import { close, open } from "./machine"
import { OPTIONS } from "./options"
import type { CrewStep, State } from "./types"

/** The fewest players a table seats: two, with JARVIS as the third crew member (pp. 19–20). */
export const MIN_PLAYERS = 2
/** The most players a table seats: five (p. 2). */
export const MAX_PLAYERS = 5

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up: the first attempt of the mission is dealt (pp. 8, 19–20). Everything comes from `seed` (drawn when missing): the same seed and the same options deal
 * the same game. The log opens with the attempt.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: number }): CrewStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: seats.length })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))
  const state: State = {
    options,
    seats,
    ids: [],
    rng: rng.save(),
    idsRng: idsRng.save(),
    attempt: 0,
    distress: false,
    phase: "tricks",
    commander: 0,
    order: [],
    hands: [],
    jarvis: null,
    tasks: [],
    answers: [],
    named: [],
    side: null,
    gifts: {},
    proposal: null,
    accepted: [],
    passed: [],
    radio: [],
    trick: [],
    tricks: [],
  }
  const ctx = open(state)
  dealAttempt(ctx, 1)
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: number }): State {
  return setupStep(args).state
}
