import { type PlayerInfo, assertPlayers, createSaveableRng, deal, issueIds, normalizeOptions, randomSeed, shuffle, sideSeed, type Seed } from "@pbgo/engine-kit"
import { CATALOGUE, dealOf } from "./catalogue"
import { sortHand } from "./machine"
import { OPTIONS } from "./options"
import type { State, TrioStep } from "./types"

/** The leaflet seats 3 to 6 players in its individual rules (p. 1). */
export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 6

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffle. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up (leaflet p. 2): the 36 cards shuffled and dealt face down, 9 to each player and 9 to the middle at 3
 * players, 7 and 8 at 4, 6 and 6 at 5, 5 and 6 at 6; each hand sorted, lowest first; the middle laid in places, one card each; and a first player drawn from
 * the seed (the reading validated for "the player who ate avocado the most recently"); play then goes clockwise, in the order of the seats. Everything comes
 * from `seed` (drawn when missing): the same seed and the same options deal the same game. The log opens with who plays first.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): TrioStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))

  const ids = issueIds(CATALOGUE.length, idsRng)
  const sizes = dealOf(n)
  const dealt = deal(shuffle(ids, rng), n, sizes.hand)
  const turn = Math.floor(rng() * n)

  const state: State = {
    options,
    seats,
    ids,
    rng: rng.save(),
    hands: dealt.hands.map((hand) => sortHand({ ids }, hand)),
    middle: dealt.pile.slice(0, sizes.middle),
    shown: [],
    won: seats.map(() => []),
    turn,
  }
  return { state, events: [{ event: { kind: "start", first: seats[turn]! } }] }
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): State {
  return setupStep(args).state
}
