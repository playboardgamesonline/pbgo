import { type PlayerInfo, type Seed, assertPlayers, createSaveableRng, normalizeOptions, randomSeed, sideSeed } from "@pbgo/engine-kit"
import { close, open } from "./machine"
import { firstRound } from "./round"
import type { OmensStep, State } from "./types"

export const MIN_PLAYERS = 4
export const MAX_PLAYERS = 6

/** Salt of the stream of the card ids: it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/** A new game and what happened while it was set up: the Absolutes make the teams, then round 1 is dealt. The same seed deals the same game. */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): OmensStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const seats = players.map((player) => player.id)
  const seed = args.seed ?? randomSeed()
  const state: State = {
    options: normalizeOptions({}, args.options, { playerCount: seats.length }),
    seats,
    teams: seats.map(() => 0),
    cards: [],
    ids: [],
    rng: createSaveableRng(seed).save(),
    idsRng: createSaveableRng(sideSeed(seed, IDS_STREAM)).save(),
    round: 0,
    bout: 1,
    starter: 0,
    stage: { kind: "play", seat: 0, front: 0 },
    hands: seats.map(() => []),
    table: [],
    law: null,
    discard: [],
    rest: [],
    next: null,
    bouts: seats.map(() => 0),
    shed: seats.map(() => 0),
    sheet: [],
  }
  const ctx = open(state)
  firstRound(ctx)
  return close(ctx)
}

export const setupGame = (args: Parameters<typeof setupStep>[0]): State => setupStep(args).state
