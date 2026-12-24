import { type PlayerInfo, assertPlayers, createSaveableRng, deal, issueIds, normalizeOptions, randomSeed, shuffle, sideSeed, type Seed } from "@pbgo/engine-kit"
import { BONUS_TILES, CLUE_TOKENS, COLORS, catalogueOf } from "./catalogue"
import { handSize, newHeld } from "./machine"
import { OPTIONS, colorsInPlay, playsFlamboyants } from "./options"
import type { HanabiStep, State } from "./types"

/** The booklet seats 2 to 5 players (2019 rulebook, p. 1). */
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 5

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffle. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up (p. 2): the 8 blue tokens in the lid and no red one, the 50 cards (and the 10 of each card expansion the table plays: Grands Feux, pp. 9–10) shuffled into the draw pile, a hand
 * of 5 cards to each player at 2 or 3 players and of 4 at 4 or 5, and a first player drawn from the seed (the reading validated for "the player with the
 * most colourful clothes"); play then goes clockwise, in the order of the seats. A hand is filled as a draw fills it, each card dealt to the left end of
 * the row, so the first card dealt ends at the right. Everything comes from `seed` (drawn when missing): the same seed and the same options deal the same
 * game. The log opens with who plays first.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): HanabiStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))

  const ids = issueIds(catalogueOf(colorsInPlay(options)).length, idsRng)
  const dealt = deal(shuffle(ids, rng), n, handSize(n))
  const turn = Math.floor(rng() * n)
  // 5 Flamboyants: the six bonus tiles shuffled face down near the draw pile (Grands Feux, p. 11)
  const tiles = playsFlamboyants(options) ? shuffle(BONUS_TILES.map((_, i) => i), rng) : null

  const state: State = {
    options,
    seats,
    ids,
    rng: rng.save(),
    deck: dealt.pile,
    hands: dealt.hands.map((cards) => [...cards].reverse().map(newHeld)),
    fireworks: COLORS.map(() => []),
    discard: [],
    clues: CLUE_TOKENS,
    mistakes: 0,
    turn,
    turnsLeft: null,
    ...(tiles === null ? {} : { tiles, spentTiles: [], bonus: null }),
  }
  return { state, events: [{ event: { kind: "start", first: seats[turn]! } }] }
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): State {
  return setupStep(args).state
}
