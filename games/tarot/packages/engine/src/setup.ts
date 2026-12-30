import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { TAROT_OPTIONS } from "./options"
import { deal } from "./round"
import type { TarotOptions, TarotStep } from "./types"

/** The French Tarot is played by three, four or five (at five, the taker calls a king to find a partner) */
export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 5

export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): TarotStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  const ctx = open({
    rng: rng.save(),
    options: normalizeOptions(TAROT_OPTIONS, options) as TarotOptions,
    players: players.map(({ id }) => ({ id, hand: [], taken: [], scores: [] })),
    round: 0,
    // the last seat deals the first round, so the first seat speaks and leads first
    dealer: players.length - 1,
    phase: "bidding",
    chien: [],
    said: [],
    contract: null,
    taker: null,
    called: null,
    partner: null,
    partnerKnown: false,
    aside: [],
    activePlayer: 0,
    trick: [],
    lastTrick: null,
    tricksPlayed: 0,
    excuse: null,
    petitAuBout: null,
    handfuls: [],
    slam: null,
    winners: [],
    timer: null,
  })
  deal(ctx, 1)
  return closeStep(ctx)
}
