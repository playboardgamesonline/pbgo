import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { BELOTE_OPTIONS } from "./options"
import { deal } from "./round"
import type { BeloteOptions, BeloteStep } from "./types"

/** Belote is played by four, two teams of partners sitting across */
export const MIN_PLAYERS = 4
export const MAX_PLAYERS = 4

export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): BeloteStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(BELOTE_OPTIONS, options) as BeloteOptions,
    players: players.map(({ id }) => ({ id, hand: [] })),
    teams: [
      { taken: [], tricks: 0, pointsPerRound: [] },
      { taken: [], tricks: 0, pointsPerRound: [] },
    ],
    round: 0,
    // the last seat deals the first round, so the first seat speaks and leads first
    dealer: players.length - 1,
    phase: "bidding",
    turned: null,
    stock: [],
    bidTurn: 1,
    said: [],
    activePlayer: 0,
    trump: null,
    taker: null,
    trick: [],
    lastTrick: null,
    tricksPlayed: 0,
    belote: null,
    timer: null,
  })
  deal(ctx, 1)
  return closeStep(ctx)
}
