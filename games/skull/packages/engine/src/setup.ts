import { type SetupArgs, assertPlayers, closeStep, createSaveableRng, issueIds, randomSeed } from "@pbgo/engine-kit"
import { open } from "./machine"
import { beginRound } from "./round"
import { DISCS_EACH, MAX_PLAYERS, MIN_PLAYERS, type SkullStep } from "./types"

export function setupStep({ players, seed = randomSeed() }: SetupArgs): SkullStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const rng = createSaveableRng(seed)
  // The rulebook lets the table choose who starts the first round: it is drawn
  const first = Math.floor(rng() * players.length)
  const ids = issueIds(players.length * DISCS_EACH, rng)
  const ctx = open({
    rng: rng.save(),
    ids,
    players: players.map(({ id }, seat) => ({ id, hand: ids.slice(seat * DISCS_EACH, (seat + 1) * DISCS_EACH), stack: [], up: 0, wins: 0, passed: false })),
    round: 0,
    first,
    stage: { kind: "place" },
  })
  beginRound(ctx, first)
  return closeStep(ctx)
}
