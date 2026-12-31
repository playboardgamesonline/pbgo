import { type GameLength, type SetupArgs, assertPlayers, closeStep, createSaveableRng, keptGoal, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { startRound } from "./round"
import { TARGET } from "./scoring"
import type { GameStep } from "./types"

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 5

/** What a total may reach, by the speed of the table: the 40 of the rules, which the score track is printed for (about three rounds), and 30 at a fast one (about two). Under that a single round often ends the game: nobody climbs, and nobody can be pushed */
export const goalFor = (length: GameLength): number => ({ short: 30, usual: TARGET, full: TARGET })[length]

/** A new game, its first round dealt: the first leader is drawn */
export function setupStep({ players, seed = randomSeed(), goal }: SetupArgs): GameStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const leader = Math.floor(rng() * players.length)
  const ctx = open({ options: {}, ...keptGoal({ goal }), seats: players.map(({ id }) => id), rng: rng.save(), round: 0, hands: [], piles: [], leader, trick: [], lastTrick: [], cancelled: [], scores: [] })
  startRound(ctx, leader)
  return closeStep(ctx)
}
