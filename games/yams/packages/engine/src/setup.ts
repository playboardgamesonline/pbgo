import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { emptySheet, open } from "./machine"
import { YAMS_OPTIONS } from "./options"
import type { YamsOptions, YamsStep } from "./types"

/** Yam's is played alone or with friends: each player fills their own column of the sheet */
export const MIN_PLAYERS = 1
export const MAX_PLAYERS = 8

export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): YamsStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(YAMS_OPTIONS, options) as YamsOptions,
    players: players.map(({ id }) => ({ id, scores: emptySheet(), extra: 0 })),
    phase: "playing",
    round: 1,
    activePlayer: 0,
    dice: [],
    rolls: 0,
    thrown: 0,
    timer: null,
  })
  return closeStep(ctx)
}
