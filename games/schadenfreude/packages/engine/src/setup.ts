import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { startRound } from "./round"
import type { GameStep } from "./types"

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 5

/** A new game, its first round dealt: the first leader is drawn */
export function setupStep({ players, seed = randomSeed() }: SetupArgs): GameStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const leader = Math.floor(rng() * players.length)
  const ctx = open({ options: {}, seats: players.map(({ id }) => id), rng: rng.save(), round: 0, hands: [], piles: [], leader, trick: [], lastTrick: [], cancelled: [], scores: [] })
  startRound(ctx, leader)
  return closeStep(ctx)
}
