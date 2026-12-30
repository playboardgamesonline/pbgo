import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, normalizeOptions, randomSeed, shuffle } from "@pbgo/engine-kit"
import { begin } from "./actions"
import { handSize, open } from "./machine"
import { OPTIONS } from "./options"
import { FIRST, type GameStep, PILES, TOTAL, cardNumbered } from "./types"

export const MIN_PLAYERS = 1
export const MAX_PLAYERS = 5

export function setupStep({ players, options: chosen, seed = randomSeed() }: SetupArgs): GameStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const options = normalizeOptions(OPTIONS, chosen, { playerCount: players.length })
  const rng = createSaveableRng(seed)
  const deck = shuffle(Array.from({ length: TOTAL }, (_, i) => cardNumbered(FIRST + i)), rng)
  const size = handSize(players.length, options.smallHands === true)
  const ctx = open({
    options,
    rng: rng.save(),
    players: players.map(({ id }) => ({ id, hand: deck.splice(0, size), signals: PILES.map(() => null) })),
    phase: "start",
    turn: 0,
    laid: 0,
    deck,
    piles: PILES.map(() => []),
  })
  // The players agree on who begins; alone, there is nothing to agree on
  if (players.length === 1) begin(ctx, 0)
  return closeStep(ctx)
}
