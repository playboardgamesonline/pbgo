import { type PlayerInfo, assertPlayers, createSaveableRng, deal, issueIds, noteEvent, normalizeOptions, playerAt, randomSeed, shuffle, sideSeed, type Seed } from "@pbgo/engine-kit"
import { MAX_PLAYERS, MIN_PLAYERS, ROLE_CARDS, TEAM_KEYS, WIRE_CARDS, roleCardsOf, rolesAt, wiresInPlay } from "./catalogue"
import { close, open, roleFace } from "./machine"
import { OPTIONS } from "./options"
import { dealRound } from "./round"
import type { State, TimeBombStep } from "./types"

/** Salt of the stream of the card ids (see `sideSeed`): it never moves the stream of the shuffles. */
const IDS_STREAM = 1

/**
 * A new game, and what happened while it was set up (rulebook, pp. 8-9). Everything comes from `seed` (drawn when missing): the same seed deals the same game. A table of the wrong size, an empty id or the
 * same id twice is refused with `INVALID_PLAYERS`.
 *
 * 1. The first player is drawn among the seats: the booklet says the last player to have been to London, which a screen cannot know (the reading validated for p. 9). They take the wire cutters.
 * 2. The role cards the table prepares (p. 8): the faces of each team are drawn at random among the team's (the reading validated for p. 8), then all of them are shuffled and one is dealt face down to each
 *    player, who looks at it; at 4 and 7 players the card left over is set aside, unseen. The others stay in the box.
 * 3. The wire cards the table uses (p. 9) are shuffled and five are dealt to each player, who looks at them and lays them face down (`dealRound`).
 */
export function setupStep(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): TimeBombStep {
  const { players } = args
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const n = players.length
  const seats = players.map((player) => player.id)
  const options = normalizeOptions(OPTIONS, args.options, { playerCount: n })
  const seed = args.seed ?? randomSeed()
  const rng = createSaveableRng(seed)
  // the ids reach the clients: they come from a side stream, never from the one that shuffles, and from one call, so that a role card and a wire card never hold the same
  const ids = issueIds(ROLE_CARDS.length + WIRE_CARDS.length, createSaveableRng(sideSeed(seed, IDS_STREAM)))
  const roleIds = ids.slice(0, ROLE_CARDS.length)
  const wireIds = ids.slice(ROLE_CARDS.length)

  const first = Math.floor(rng() * n)
  const prepared = rolesAt(n)
  const faces = TEAM_KEYS.flatMap((team) => shuffle(roleCardsOf(team), rng).slice(0, prepared[team]))
  const { hands, pile: left } = deal(shuffle(faces, rng).map((card) => idAt(roleIds, card)), n, 1)
  const state: State = {
    options,
    seats,
    roleIds,
    wireIds,
    // after the first player and the role cards: the deal of the wires goes on from here
    rng: rng.save(),
    first,
    roles: hands.map((hand) => idAt(hand, 0)),
    aside: left[0] ?? null,
    wires: seats.map(() => []),
    cuts: [],
  }
  const ctx = open(state)
  state.roles.forEach((role, seat) => {
    const player = playerAt(seats, seat)
    noteEvent(ctx, { kind: "role", player, role: roleFace(state, role) }, { to: [player], masked: { kind: "role", player } })
  })
  dealRound(ctx, wiresInPlay(n).map((card) => idAt(wireIds, card)))
  return close(ctx)
}

/** A new game: the state of `setupStep`. */
export function setupGame(args: { players: readonly PlayerInfo[]; options?: unknown; seed?: Seed }): State {
  return setupStep(args).state
}

/** The entry `index` of a list that has it: a list too short is a bug of the game. */
function idAt(list: readonly number[], index: number): number {
  const id = list[index]
  if (id === undefined) throw new RangeError(`There is no entry ${index} in a list of ${list.length}`)
  return id
}
