import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { HEARTS_OPTIONS } from "./options"
import { deal } from "./round"
import type { HeartsOptions, HeartsStep } from "./types"

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 6

export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): HeartsStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(HEARTS_OPTIONS, options) as HeartsOptions,
    players: players.map(({ id }) => ({ id, hand: [], taken: [], pointsPerRound: [] })),
    round: 0,
    phase: "passing",
    passes: {},
    activePlayer: 0,
    trick: [],
    lastTrick: null,
    tricksPlayed: 0,
    heartsBroken: false,
    timer: null,
  })
  deal(ctx, 1)
  return closeStep(ctx)
}
