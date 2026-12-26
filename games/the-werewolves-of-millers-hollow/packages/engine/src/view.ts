import { doubleOf, variantsOf, wolfCount } from "./roles"
import {
  actorsOf,
  canAccuse,
  canBite,
  harvest,
  living,
  neighbours,
  faceOf,
  hasPower,
  holderOf,
  homeOf,
  isNight,
  isOver,
  isWolf,
  livingWolves,
  occupant,
  partnerOf,
  roleOf,
  votersOf,
} from "./machine"
import { results } from "./results"
import { DAY_STEPS, type MeView, NIGHT_STEPS, NOBODY, type NightStep, type Phase, type PlayerView, type Room, type State } from "./types"

/**
 * Whether `viewer` (a seat, or `null` for anybody outside the table) may know the card of `seat` (rules spec, "Who sees what"): their own, a dead player's, the Trusted Villager's and the revealed Village Idiot's,
 * which are public (Characters p. 6, New Moon p. 24), every card once the game is over or the viewer is dead (reading "Speaking online"). The Werewolves know who the others are, not their cards (reading "What the
 * Werewolves know of each other"); what the Seer or the Confessor saw is in their log, not here.
 */
export function knows(s: State, viewer: number | null, seat: number): boolean {
  if (isOver(s) || !s.alive[seat] || s.idiot === seat || roleOf(s, seat) === "trustedVillager") return true
  // Double You's small complication: every character is shown, the side card is the secret (New Moon p. 11)
  if (doubleOf(s.options) === "small") return true
  return knowsSecond(s, viewer, seat)
}

/** Whether `viewer` may know the second card of `seat` with Double You: their own, a dead player's, every card once the game is over or the viewer is dead. */
export function knowsSecond(s: State, viewer: number | null, seat: number): boolean {
  if (isOver(s) || !s.alive[seat]) return true
  if (viewer === null) return false
  return viewer === seat || !s.alive[viewer]
}

/** The seat that may see the cards of the middle: the player who was dealt the Thief, and the dead. */
export function seesMiddle(s: State, viewer: number | null): boolean {
  if (viewer === null) return isOver(s)
  return viewer === s.thief || !s.alive[viewer] || isOver(s)
}

/** The seat that may see the Actor's cards: the Actor, and the dead. */
export function seesAside(s: State, viewer: number | null): boolean {
  if (viewer === null) return isOver(s)
  return holderOf(s, "actor") === viewer || !s.alive[viewer] || isOver(s)
}

const target = (s: State, seat: number | null | undefined): string | null => (seat === null || seat === undefined || seat === NOBODY ? null : s.seats[seat]!)
const isDay = (phase: Phase): boolean => (DAY_STEPS as readonly Phase[]).includes(phase)
const VOTES: readonly Phase[] = ["election", "captain", "vote"]

/** The steps of the night that come after the Werewolves', in which they (and the Cursed Wolf-Father) still know their victim. */
const afterWolves = (phase: Phase): boolean => isNight(phase) && NIGHT_STEPS.indexOf(phase as NightStep) > NIGHT_STEPS.indexOf("wolves")

/** The Harvest Festival's limits on whom the viewer may choose now (New Moon pp. 13–17): the Werewolves and the Big Bad Wolf, the Defender, the Hunter, a lover in the vote; `null` elsewhere. */
function reachOf(s: State, seat: number): string[] | null {
  if (!harvest(s)) return null
  const ids = (seats: readonly number[]) => s.seats.filter((_, other) => seats.includes(other))
  switch (s.phase) {
    case "wolves":
    case "bigBadWolf":
      return isWolf(s, seat) ? ids(living(s).filter((other) => canBite(s, seat, other))) : null
    case "defender":
      return ids([seat, ...neighbours(s, seat)])
    case "hunter":
      return s.shooters[0] === seat ? ids(neighbours(s, seat)) : null
    case "vote":
      return ids(living(s).filter((other) => canAccuse(s, seat, other)))
    default:
      return null
  }
}

function meOf(s: State, seat: number): MeView {
  const wolf = isWolf(s, seat)
  const dead = !s.alive[seat]
  const role = roleOf(s, seat)
  const witch = holderOf(s, "witch") === seat
  const partner = partnerOf(s, seat)
  const lovers = holderOf(s, "cupid") === seat || dead || isOver(s) ? s.lovers.map((lover) => s.seats[lover]!) : []
  const wolvesStep = s.phase === "wolves"
  const family = role === "sister" || role === "brother" ? s.seats.filter((_, other) => other !== seat && roleOf(s, other) === role) : []
  const piper = holderOf(s, "piper") === seat
  const charmed = piper || s.charmed[seat] || dead ? s.seats.filter((_, other) => s.charmed[other]) : []
  const victim = (s.phase === "witch" && witch && s.alive[seat] && s.heal) || (wolf && afterWolves(s.phase)) ? target(s, s.victim) : null
  return {
    seat,
    reach: reachOf(s, seat),
    secret: s.deceitful === seat ? target(s, s.secret) : null,
    card: faceOf(s, s.held[seat]!),
    second: s.duo.length > 0 ? faceOf(s, s.duo[seat]!) : null,
    lover: target(s, partner),
    lovers,
    wolves: wolf ? s.seats.filter((_, other) => other !== seat && isWolf(s, other)) : [],
    family,
    charmed,
    model: role === "wildChild" || dead ? target(s, s.model) : null,
    middle: seesMiddle(s, seat) ? s.middle.map((card) => faceOf(s, card)) : [],
    aside: seesAside(s, seat) ? s.aside.map((card) => faceOf(s, card)) : [],
    acting: role === "actor" && s.acting !== null ? faceOf(s, s.acting) : null,
    turn: isNight(s.phase) && actorsOf(s).includes(seat),
    picks: wolvesStep && wolf ? livingWolves(s).map((other) => ({ playerId: s.seats[other]!, target: target(s, s.picks[s.seats[other]!]) })) : [],
    peek:
      wolvesStep && s.spied && hasPower(s, seat, "littleGirl")
        ? livingWolves(s)
            .flatMap((other) => {
              const picked = target(s, s.picks[s.seats[other]!])
              return picked === null ? [] : [picked]
            })
            .sort()
        : [],
    spying: wolvesStep && wolf && s.spied,
    victim,
    potions: witch && !dead ? { heal: s.heal, poison: s.poison } : null,
    shieldedLast: s.phase === "defender" && hasPower(s, seat, "defender") ? target(s, s.lastShielded) : null,
    powers: {
      fox: hasPower(s, seat, "fox") && !s.foxLost,
      infect: hasPower(s, seat, "cursedWolfFather") && !s.cursedUsed,
      burn: hasPower(s, seat, "pyromaniac") && !s.pyroUsed,
      judge: hasPower(s, seat, "judge") && !s.judgeUsed && !s.judgeCalled,
    },
    vote: VOTES.includes(s.phase) ? target(s, s.votes[s.seats[seat]!]) : null,
    canVote: (VOTES.includes(s.phase) && s.seats[seat]! in s.votes) || (s.phase === "chain" && s.chooser === seat),
    mesmerized: wolf || dead || isOver(s) ? s.seats.filter((_, other) => s.mesmerized[other] === true) : s.mesmerized[seat] ? [s.seats[seat]!] : [],
    wrote: s.phase === "wall" && typeof s.lines[s.seats[seat]!] === "string",
  }
}

/**
 * The rooms of the chat (reading "The rooms of the night"): the table is for the living by day; the Werewolves speak in their room in their steps, the Sisters and the Brothers in their own in theirs; the dead speak
 * among themselves at any time and read every room. A player who may read a room reads all of it, what was written before they could included.
 */
export function chatOf(s: State, playerId: string): { table: boolean; rooms: { key: Room; write: boolean }[] } {
  const seat = s.seats.indexOf(playerId)
  if (seat < 0) return { table: false, rooms: [] }
  const over = isOver(s)
  const dead = !s.alive[seat] || over
  const rooms: { key: Room; write: boolean }[] = []
  const wolfSteps: readonly Phase[] = ["wolves", "bigBadWolf", "infect"]
  if (dead || isWolf(s, seat)) rooms.push({ key: "wolves", write: !dead && wolfSteps.includes(s.phase) })
  if (s.specials.includes("sisters") && (dead || roleOf(s, seat) === "sister")) rooms.push({ key: "sisters", write: !dead && s.phase === "sisters" })
  if (s.specials.includes("brothers") && (dead || roleOf(s, seat) === "brother")) rooms.push({ key: "brothers", write: !dead && s.phase === "brothers" })
  if (dead) rooms.push({ key: "dead", write: true })
  return { table: over || (s.alive[seat] === true && isDay(s.phase)), rooms }
}

/** What `playerId` sees of the game (`null`: anybody outside the table). */
export function playerView(s: State, playerId: string | null): PlayerView {
  const index = playerId === null ? -1 : s.seats.indexOf(playerId)
  const viewer = index < 0 ? null : index
  const doneOf = (id: string): boolean => {
    if (VOTES.includes(s.phase)) return s.votes[id] !== null && s.votes[id] !== undefined
    if (s.phase === "debate") return s.ready[id] === true
    if (s.phase === "wall") return typeof s.lines[id] === "string"
    return false
  }
  const day = isDay(s.phase)
  const voters = s.phase === "debate" || s.phase === "vote" ? votersOf(s) : null
  const innkeeper = occupant(s, "tavern")
  // standings: none, a game of hidden sides has no score to show while it goes on
  return {
    phase: s.phase,
    night: s.night,
    day: s.day,
    mix: {
      wolves: wolfCount(s.seats.length, s.options),
      specials: [...s.specials],
      sheriff: s.options.sheriff === true,
      thief: s.specials.includes("thief"),
      village: s.homes.length > 0,
      variants: variantsOf(s.options),
      double: doubleOf(s.options),
    },
    players: s.seats.map((id, seat) => ({
      id,
      alive: s.alive[seat]!,
      card: knows(s, viewer, seat) ? faceOf(s, s.held[seat]!) : null,
      second: s.duo.length > 0 && knowsSecond(s, viewer, seat) ? faceOf(s, s.duo[seat]!) : null,
      sheriff: s.sheriff === seat,
      captain: s.captain === seat,
      home: homeOf(s, seat),
      used: s.used[seat] === true,
      group: s.groups.length > 0 ? s.groups[seat]! : null,
      poster: s.raven === seat && day,
      silenced: voters !== null && s.alive[seat] === true && !voters.includes(seat),
      done: doneOf(id),
    })),
    me: viewer === null ? null : meOf(s, viewer),
    condemned: target(s, s.condemned),
    pleaded: s.pleaded,
    innkeeperVote: s.phase === "vote" && innkeeper !== null ? target(s, s.votes[s.seats[innkeeper]!]) : null,
    sheriffVote: s.phase === "vote" && harvest(s) && s.sheriff !== null ? target(s, s.votes[s.seats[s.sheriff]!]) : null,
    disgrace: s.disgrace,
    standing: s.standing.map((seat) => s.seats[seat]!),
    chooser: target(s, s.chooser),
    canSpeak: viewer !== null && chatOf(s, s.seats[viewer]!).table,
    timer: s.timer === null ? null : { seconds: s.timer.seconds },
    results: results(s),
  }
}

/** The character of `seat`, for the tests and the debug panel. */
export const characterOf = roleOf
