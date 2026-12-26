import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { RAMI_OPTIONS } from "./options"
import { deal } from "./round"
import type { RamiOptions, RamiStep } from "./types"

/** Rami is played by 2 to 6 with the two decks */
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): RamiStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(RAMI_OPTIONS, options) as RamiOptions,
    players: players.map(({ id }) => ({ id, hand: [], opened: false, penalties: [] })),
    round: 0,
    // the last seat deals the first round, so the first seat plays first
    dealer: players.length - 1,
    phase: "playing",
    turnStep: "draw",
    activePlayer: 0,
    stock: [],
    discard: [],
    melds: [],
    restocks: 0,
    taken: null,
    timer: null,
  })
  deal(ctx, 1)
  return closeStep(ctx)
}
