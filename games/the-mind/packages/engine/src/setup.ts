import { type GameLength, type SetupArgs, assertPlayers, closeStep, createSaveableRng, keptGoal, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { startLevel } from "./actions"
import { open } from "./machine"
import { OPTIONS } from "./options"
import { type GameStep, LEVELS } from "./types"

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4

/** The levels to clear: half of the rulebook's at a fast table, all of them at any other */
export const goalFor = (length: GameLength, players: number): number => (length === "short" ? LEVELS[players]! / 2 : LEVELS[players]!)

/** The table starts with a life for each player and one star */
export function setupStep({ players, options: chosen, seed = randomSeed(), goal }: SetupArgs): GameStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const ctx = open({
    ...keptGoal({ goal }),
    options: normalizeOptions(OPTIONS, chosen, { playerCount: players.length }),
    rng: createSaveableRng(seed).save(),
    players: players.map(({ id }) => ({ id, hand: [], ready: false, star: false, against: false, waitedAt: null })),
    phase: "focus",
    level: 1,
    lives: players.length,
    stars: 1,
    pile: [],
    aside: [],
    since: null,
  })
  startLevel(ctx, 1)
  return closeStep(ctx)
}
