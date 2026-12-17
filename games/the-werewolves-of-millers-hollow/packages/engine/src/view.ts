import { specialsOf, wolvesFor } from "./roles"
import { actorsOf, faceOf, holderOf, isNight, isOver, isWolf, livingWolves, partnerOf, roleOf } from "./machine"
import { results } from "./results"
import { type MeView, NOBODY, type PlayerView, type State } from "./types"

/**
 * Whether `viewer` (a seat, or `null` for anybody outside the table) may know the card of `seat` (rules spec, "Who sees what"): their own, a dead player's, every card once the game is over or the viewer is dead
 * (reading "Speaking online"), and the other Werewolves to a Werewolf. What the Seer saw is in the Seer's log, not here.
 */
export function knows(s: State, viewer: number | null, seat: number): boolean {
  if (isOver(s) || !s.alive[seat]) return true
  if (viewer === null) return false
  if (viewer === seat || !s.alive[viewer]) return true
  return isWolf(s, viewer) && isWolf(s, seat)
}

/** The seat that may see the cards of the middle: the player who was dealt the Thief, and the dead. */
export function seesMiddle(s: State, viewer: number | null): boolean {
  if (viewer === null) return isOver(s)
  return viewer === s.thief || !s.alive[viewer] || isOver(s)
}

const target = (s: State, seat: number | null | undefined): string | null => (seat === null || seat === undefined || seat === NOBODY ? null : s.seats[seat]!)

function meOf(s: State, seat: number): MeView {
  const wolf = isWolf(s, seat)
  const dead = !s.alive[seat]
  const witch = holderOf(s, "witch") === seat
  const partner = partnerOf(s, seat)
  const lovers = holderOf(s, "cupid") === seat || dead || isOver(s) ? s.lovers.map((lover) => s.seats[lover]!) : []
  const wolvesStep = s.phase === "wolves"
  return {
    seat,
    card: faceOf(s, s.held[seat]!),
    lover: target(s, partner),
    lovers,
    wolves: wolf ? s.seats.filter((_, other) => other !== seat && isWolf(s, other)) : [],
    middle: seesMiddle(s, seat) ? s.middle.map((card) => faceOf(s, card)) : [],
    acting: isNight(s.phase) && actorsOf(s).includes(seat),
    picks: wolvesStep && wolf ? livingWolves(s).map((other) => ({ playerId: s.seats[other]!, target: target(s, s.picks[s.seats[other]!]) })) : [],
    peek:
      wolvesStep && s.spied && holderOf(s, "littleGirl") === seat
        ? livingWolves(s).flatMap((other) => {
            const picked = target(s, s.picks[s.seats[other]!])
            return picked === null ? [] : [picked]
          }).sort()
        : [],
    spying: wolvesStep && wolf && s.spied,
    victim: s.phase === "witch" && witch && s.alive[seat] && s.heal ? target(s, s.victim) : null,
    potions: witch && !dead ? { heal: s.heal, poison: s.poison } : null,
    vote: s.phase === "election" || s.phase === "vote" ? target(s, s.votes[s.seats[seat]!]) : null,
  }
}

/** What `playerId` sees of the game (`null`: anybody outside the table). */
export function playerView(s: State, playerId: string | null): PlayerView {
  const index = playerId === null ? -1 : s.seats.indexOf(playerId)
  const viewer = index < 0 ? null : index
  const doneOf = (id: string): boolean => {
    if (s.phase === "election" || s.phase === "vote") return s.votes[id] !== null && s.votes[id] !== undefined
    if (s.phase === "debate") return s.ready[id] === true
    return false
  }
  const day = s.phase === "election" || s.phase === "debate" || s.phase === "vote" || s.phase === "hunter" || s.phase === "succession"
  // standings: none, a game of hidden sides has no score to show while it goes on
  return {
    phase: s.phase,
    night: s.night,
    day: s.day,
    mix: { wolves: wolvesFor(s.seats.length), specials: specialsOf(s.options), sheriff: s.options.sheriff === true, thief: s.options.thief === true },
    players: s.seats.map((id, seat) => ({
      id,
      alive: s.alive[seat]!,
      card: knows(s, viewer, seat) ? faceOf(s, s.held[seat]!) : null,
      sheriff: s.sheriff === seat,
      done: doneOf(id),
    })),
    me: viewer === null ? null : meOf(s, viewer),
    canSpeak: viewer !== null && s.alive[viewer] === true && day,
    timer: s.timer === null ? null : { seconds: s.timer.seconds },
    results: results(s),
  }
}

/** The character of `seat`, for the tests and the debug panel. */
export const characterOf = roleOf
