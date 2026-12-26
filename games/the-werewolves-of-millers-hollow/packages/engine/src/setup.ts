import { type SetupArgs, assertPlayers, createSaveableRng, issueIds, normalizeOptions, noteEvent, randomSeed, shuffle, sideSeed } from "@pbgo/engine-kit"
import { close, open, settle, startNight, tell } from "./machine"
import { OPTIONS } from "./options"
import { ROLE_KEYS, type RoleKey, actorCards, dealtSpecials, deckFor, doubleDecks, doubleOf } from "./roles"
import { BUILDINGS, type Building, type State, VAGABOND, type WerewolfStep } from "./types"

/** The platform seats 12 at the most for now: the rulebook's 13 to 18 are left out (rules spec, "Not in this spec"). */
export const MIN_PLAYERS = 8
export const MAX_PLAYERS = 12

/** The Farms of The Village when the table plays with them (The Village p. 6). */
export const FARMS = 6

/**
 * The buildings of a table with The Village: one of each, the Farms with the option, shuffled and given to the first seats of a shuffled order; the other players are Vagabonds (The Village p. 5).
 */
function homesFor(players: number, farms: boolean, rng: () => number): number[] {
  const buildings: Building[] = [...BUILDINGS.filter((building) => building !== "farm"), ...(farms ? Array<Building>(FARMS).fill("farm") : [])]
  const order = shuffle(
    Array.from({ length: players }, (_, seat) => seat),
    rng,
  )
  const picked = shuffle(buildings, rng).slice(0, players)
  const homes = Array<number>(players).fill(VAGABOND)
  picked.forEach((building, i) => {
    homes[order[i]!] = BUILDINGS.indexOf(building)
  })
  return homes
}

/**
 * A new game: the deck of the table shuffled, one card dealt to each player and, with the Thief, two left in the middle (pp. 9–11), with the Actor three more aside (Characters p. 10); the buildings of The Village
 * given out; the first night begins, or with the Angel a first day (Characters p. 7). The ids of the cards come from a side stream of the seed, so they say nothing of the shuffle.
 */
export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): WerewolfStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const resolved = normalizeOptions(OPTIONS, options, { playerCount: players.length })
  const n = players.length
  const rng = createSaveableRng(seed)
  const specials = dealtSpecials(n, resolved)
  const double = doubleOf(resolved)
  const decks = doubleDecks(n)
  // Double You: the characters and the sides dealt apart (the small complication), or shuffled together and dealt two by two (the great one), New Moon p. 11
  const pool = double === "great" ? shuffle([...decks.faces, ...decks.sides], rng) : double === "small" ? [...shuffle(decks.faces, rng), ...shuffle(decks.sides, rng)] : null
  const deck = pool ?? shuffle(deckFor(n, resolved), rng)
  const aside: RoleKey[] = specials.includes("actor") ? actorCards(deck, resolved, (from) => from[Math.floor(rng() * from.length)]!) : []
  const all = [...deck, ...aside]
  const cards = all.map((role) => ROLE_KEYS.indexOf(role))
  const held = players.map((_, seat) => seat)
  const duo = pool ? players.map((_, seat) => n + seat) : []
  const middle = pool ? [] : deck.slice(n).map((_, i) => n + i)
  const thief = held.findIndex((card) => deck[card] === "thief")
  const homes = resolved.village === true ? homesFor(n, resolved.farms === true, rng) : []
  const half = Math.ceil(n / 2)
  const state: State = {
    options: resolved,
    specials,
    seats: players.map((player) => player.id),
    rng: rng.save(),
    cards,
    ids: issueIds(cards.length, createSaveableRng(sideSeed(seed, 1))),
    held,
    duo,
    middle,
    aside: aside.map((_, i) => deck.length + i),
    thief: thief < 0 ? null : thief,
    alive: players.map(() => true),
    turned: players.map(() => false),
    infected: players.map(() => false),
    charmed: players.map(() => false),
    lovers: [],
    deceitful: null,
    secret: null,
    sheriff: null,
    sheriffGone: false,
    elected: false,
    heal: true,
    // The Harvest Festival's Witch has one potion, the healing one standing for it (New Moon p. 15)
    poison: options.harvest !== true,
    night: 0,
    day: 0,
    phase: "seer",
    timer: null,
    picks: {},
    spied: false,
    victim: null,
    caught: false,
    second: null,
    betrayed: null,
    healed: false,
    poisoned: null,
    shielded: null,
    lastShielded: null,
    elderHit: false,
    disgrace: false,
    idiot: null,
    voters: null,
    scapegoat: null,
    judgeCalled: false,
    judgeUsed: false,
    wounded: null,
    acting: null,
    foxLost: false,
    // The Prejudiced Manipulator's two groups: the two halves of the table, which everybody sees (reading "The Manipulator's groups")
    groups: specials.includes("manipulator") ? players.map((_, seat) => (seat < half ? 0 : 1)) : [],
    model: null,
    houndChose: false,
    wolfFallen: false,
    cursedUsed: false,
    infecting: null,
    raven: null,
    pyroUsed: false,
    burning: null,
    angelWon: false,
    solo: [],
    homes,
    used: homes.map(() => false),
    vacant: [],
    immune: true,
    forbidden: [],
    captain: null,
    captainSuccessor: null,
    captainElected: false,
    condemned: null,
    pleaded: false,
    votes: {},
    ready: {},
    shooters: [],
    successor: null,
    after: "night",
    lastDead: null,
    standing: [],
    chooser: null,
    lines: {},
    wallDay: 0,
    mesmerized: options.trance === true ? players.map(() => false) : [],
    winner: null,
  }
  const ctx = open(state)
  const { s } = ctx
  // The Sisters and the Brothers know each other from the start (Characters p. 12)
  for (const role of ["sister", "brother"] as const) {
    const family = s.held.flatMap((card, seat) => (ROLE_KEYS[s.cards[card]!] === role ? [seat] : []))
    if (family.length > 0) tell(ctx, { type: "family", seats: family }, family.map((seat) => s.seats[seat]!))
  }
  if (specials.includes("angel")) {
    // With the Angel, the game opens on a day: a first debate and a first vote before the first night
    s.day = 1
    noteEvent(ctx, { type: "day", day: 1 })
    s.after = "morning"
    settle(ctx, undefined)
  } else startNight(ctx, undefined)
  return close(ctx)
}

export const setupGame = (args: SetupArgs): State => setupStep(args).state
