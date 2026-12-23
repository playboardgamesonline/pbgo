import { type PlayerInfo, assertPlayers, createSaveableRng, issueIds, noteEvent, normalizeOptions, playerAt, randomSeed, shuffle, sideSeed } from "@pbgo/engine-kit"
import { MAX_PLAYERS, MIN_PLAYERS, POLICY_CARDS, ROLE_CARDS, roleCardsAt } from "./catalogue"
import { close, knownSeats, open, roleFace } from "./machine"
import { OPTIONS } from "./options"
import { startRound } from "./round"
import type { SecretHitlerStep, State } from "./types"

/** Salt of the side stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up (rules spec, Setup). Everything comes from `seed` (drawn when missing): the same seed deals the same game. A table of the wrong size, an empty id or
 * the same id twice is refused with `INVALID_PLAYERS`.
 *
 * 1. The roles of the table (p. 2) are shuffled and one is dealt to each player, who looks at it; the night shows each player what they may know (p. 3): only they read either.
 * 2. The 17 Policies are shuffled into the deck; the discard and both tracks start empty, the Election Tracker on its first space (p. 2).
 * 3. A player drawn at random is the first Presidential Candidate (p. 3). OPEN POINT "The first Presidential Candidate" (to validate): the placard does not move on in the first round.
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: number }): SecretHitlerStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  // the ids reach the clients: they come from a side stream, never from the one that shuffles, and from one call, so that a role card and a Policy never hold the same
  const idsRng = createSaveableRng(sideSeed(seed, IDS_STREAM))
  const ids = issueIds(ROLE_CARDS.length + POLICY_CARDS.length, idsRng)
  const roleIds = ids.slice(0, ROLE_CARDS.length)
  const policyIds = ids.slice(ROLE_CARDS.length)

  const roles = shuffle(roleCardsAt(n), rng).map((card) => roleIds[card]!)
  const deck = shuffle(policyIds, rng)
  const first = Math.floor(rng() * n)
  const state: State = {
    options,
    seats,
    roleIds,
    policyIds,
    rng: rng.save(),
    idsRng: idsRng.save(),
    roles,
    deck,
    discard: [],
    liberal: [],
    fascist: [],
    tracker: 0,
    president: first,
    rotation: first,
    chancellor: null,
    lastElected: null,
    votes: {},
    ballots: null,
    hand: [],
    vetoRefused: false,
    investigations: [],
    executed: [],
    notHitler: [],
    phase: "nominate",
    ending: null,
  }
  const ctx = open(state)
  seats.forEach((player, seat) => {
    const knows = knownSeats(state, seat).map((other) => ({ player: playerAt(seats, other), role: roleFace(state, state.roles[other]!) }))
    noteEvent(ctx, { kind: "role", player, role: roleFace(state, state.roles[seat]!), knows }, { to: [player], masked: { kind: "role", player } })
  })
  startRound(ctx, first, first, false)
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: number }): State {
  return setupStep(args).state
}
