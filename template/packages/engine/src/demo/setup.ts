import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, keptGoal, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { DEMO_OPTIONS } from "./options"
import { deal } from "./round"
import type { DemoOptions, DemoStep } from "./types"

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

/** A new game, and what happened while it was set up: the first round is dealt. */
export function setupStep({ players, options, seed = randomSeed(), goal }: SetupArgs): DemoStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const roundLeader = Math.floor(rng() * players.length)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(DEMO_OPTIONS, options) as DemoOptions,
    ...keptGoal({ goal }),
    players: players.map(({ id }) => ({ id, hand: [], pointsPerRound: [] })),
    round: 0,
    roundLeader,
    activePlayer: roundLeader,
    trick: [],
    lastTrick: null,
    phase: "playing",
    bids: {},
    timer: null,
  })
  deal(ctx, 1)
  return closeStep(ctx)
}
