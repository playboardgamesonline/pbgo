import { closeStep, noteEvent, openStep, openSubmissions, pendingSubmissions, restoreRng, type StepContext, startTimer } from "@pbgo/engine-kit"
import { ROLE_KEYS, type RoleKey, type Special, type Winner, isWolfRole } from "./roles"
import { BUILDINGS, type Building, type Cause, type Face, NIGHT_STEPS, NOBODY, type NightStep, type Phase, type State, VAGABOND, type WerewolfEvent } from "./types"

/**
 * The flow of the game: the steps of the night and of the day, the deaths and what they set off, and the end. The actions (`actions.ts`) check what a player may do and call in here; nothing here checks a player.
 */

export type Ctx = StepContext<State, WerewolfEvent>
export const open = (state: State): Ctx => openStep<State, WerewolfEvent>(state)
export const close = closeStep

/** The length of the steps, in seconds (reading "The length of the steps"); the debate's is the table's option. */
export const NIGHT_SECONDS = 30
export const WOLVES_SECONDS = 45
export const ELECTION_SECONDS = 90
export const VOTE_SECONDS = 45
export const LAST_WORD_SECONDS = 30
/** The Lord's pardon and the Devoted Servant's moment (readings "The Lord's pardon", "The Devoted Servant's moment"). */
export const PARDON_SECONDS = 15
export const SERVANT_SECONDS = 10
/** A choice of the chain of "It surely isn't him!", and the Writing on the Wall (readings "Which variants of New Moon"). */
export const CHAIN_SECONDS = 30
export const WALL_SECONDS = 60
/** The longest line on the wall, in characters. */
export const WALL_MAX = 120
/** A step of the night with nobody to act lasts between these, drawn for each step (reading "Hiding who is still alive at night"). */
export const IDLE_SECONDS = { min: 5, max: 12 } as const
/** The Little Girl is caught one night in this many that she spies (reading "Spying online"). */
export const CAUGHT_ONE_IN = 4

// --- Reading the state

export const roleOfCard = (s: State, card: number): RoleKey => ROLE_KEYS[s.cards[card]!]!
export const roleOf = (s: State, seat: number): RoleKey => roleOfCard(s, s.held[seat]!)
/** Every character `seat` holds: their card, and with Double You their second card too (New Moon p. 11). */
export const rolesOf = (s: State, seat: number): RoleKey[] => (s.duo.length > 0 ? [roleOf(s, seat), roleOfCard(s, s.duo[seat]!)] : [roleOf(s, seat)])
/** `seat` holds a card of the Werewolves' side: with Double You, one Werewolf card of the two makes a Werewolf (New Moon p. 11). */
export const wolfCard = (s: State, seat: number): boolean => rolesOf(s, seat).some(isWolfRole)
export const faceOf = (s: State, card: number): Face => ({ id: s.ids[card]!, type: roleOfCard(s, card) })
/** A character the table plays with: its step is called whether its card is dealt or not. */
export const has = (s: State, key: Special): boolean => s.specials.includes(key)
/** A Werewolf: dealt one, or turned into one (the Wild Child, the Wolf-Hound, the infected). */
export const isWolf = (s: State, seat: number): boolean => wolfCard(s, seat) || s.turned[seat] === true
export const living = (s: State): number[] => s.seats.flatMap((_, seat) => (s.alive[seat] ? [seat] : []))
export const livingIds = (s: State): string[] => living(s).map((seat) => s.seats[seat]!)
export const livingWolves = (s: State): number[] => living(s).filter((seat) => isWolf(s, seat))

/** The Actor's card this night and day, as a character. */
export const actingRole = (s: State): RoleKey | null => (s.acting === null ? null : roleOfCard(s, s.acting))

/** The characters who win alone, whose powers the Elder's death does not take (Characters pp. 7, 15, 19; New Moon p. 28). */
const LONERS: readonly RoleKey[] = ["piper", "angel", "manipulator", "whiteWerewolf"]

/**
 * `seat` holds the power of `role` now: alive, not mesmerized (New Moon p. 20), the card's (or the Actor's card of the night), and not lost: a Villager's power is gone once the village killed the Elder (New
 * Moon p. 25); a Werewolf's and a loner's stay.
 */
export function hasPower(s: State, seat: number, role: RoleKey): boolean {
  if (!s.alive[seat] || s.mesmerized[seat] === true) return false
  const own = rolesOf(s, seat)
  if (!own.includes(role) && !(own.includes("actor") && actingRole(s) === role)) return false
  return !s.disgrace || isWolf(s, seat) || LONERS.includes(role)
}

/** The living seats that hold the power of `role` now. */
export const powerSeats = (s: State, role: RoleKey): number[] => living(s).filter((seat) => hasPower(s, seat, role))
/** The first living seat that holds the power of `role`, or `null`. */
export const powerSeat = (s: State, role: RoleKey): number | null => powerSeats(s, role)[0] ?? null

/** The seat that holds the character `role`, alive or not, or `null` when it is in the middle or not played. */
export function holderOf(s: State, role: RoleKey): number | null {
  const seat = s.seats.findIndex((_, other) => rolesOf(s, other).includes(role))
  return seat < 0 ? null : seat
}

/** The Harvest Festival is played (New Moon pp. 13–17). */
export const harvest = (s: State): boolean => s.options.harvest === true

/** The other lover of `seat`, or `null`; with the Harvest Festival's Secret Lover, the one each lover knows: the Jilted Lover and the Secret Lover know the Deceitful Lover, who knows both. */
export function partnerOf(s: State, seat: number): number | null {
  if (s.secret === seat) return s.deceitful
  if (s.lovers.length !== 2 || !s.lovers.includes(seat)) return null
  return s.lovers[0] === seat ? s.lovers[1]! : s.lovers[0]!
}

/**
 * Whether `seat` may not vote against, nor devour, `other` for love: a lover never acts against the other (p. 6); with the Harvest Festival's Secret Lover, the Jilted Lover never against the Deceitful Lover, who
 * may vote against them, and the Deceitful and the Secret Lovers never against each other (New Moon p. 17).
 */
export function lovesOf(s: State, seat: number, other: number): boolean {
  if (s.secret === null) return partnerOf(s, seat) === other
  const d = s.deceitful
  return (other === d && (s.lovers.includes(seat) || seat === s.secret)) || (seat === d && other === s.secret)
}

/** Who dies of grief with `seat` (p. 6): the other lover; with the Secret Lover, nobody for the Jilted Lover, both others for the Deceitful Lover, the Deceitful Lover for the Secret Lover (New Moon p. 16). */
export function griefOf(s: State, seat: number): number[] {
  if (s.secret === null) {
    const partner = partnerOf(s, seat)
    return partner === null ? [] : [partner]
  }
  if (seat === s.deceitful) return [...s.lovers.filter((lover) => lover !== seat), s.secret]
  if (seat === s.secret) return [s.deceitful!]
  return []
}

/** The pair of lovers who may win together (p. 18): the two lovers, or with the Secret Lover the Deceitful and the Secret Lovers (New Moon p. 16). */
export const coupleOf = (s: State): number[] => (s.secret !== null && s.deceitful !== null ? [s.deceitful, s.secret] : s.lovers)

/** The next living seat from `seat` in one direction: `1` is the left (the next seats), `-1` the right; `null` when nobody else lives. Only the living count (Characters p. 14). */
export function nextLiving(s: State, seat: number, direction: 1 | -1, when: (other: number) => boolean = () => true): number | null {
  const n = s.seats.length
  for (let i = 1; i < n; i++) {
    const other = (((seat + direction * i) % n) + n) % n
    if (s.alive[other] && when(other)) return other
  }
  return null
}

/** The two living neighbours of `seat` (fewer when fewer live). */
export function neighbours(s: State, seat: number): number[] {
  const left = nextLiving(s, seat, 1)
  const right = nextLiving(s, seat, -1)
  return [...new Set([left, right].flatMap((other) => (other === null || other === seat ? [] : [other])))]
}

// --- The Village

export const village = (s: State): boolean => s.homes.length > 0
export const homeOf = (s: State, seat: number): Building | null => (village(s) && s.homes[seat]! >= 0 ? BUILDINGS[s.homes[seat]!]! : null)
export const isVagabond = (s: State, seat: number): boolean => village(s) && s.homes[seat] === VAGABOND
/** The living occupant of `building` (the first, for a Farm), or `null`. */
export function occupant(s: State, building: Building): number | null {
  const index = BUILDINGS.indexOf(building)
  const seat = living(s).find((other) => s.homes[other] === index)
  return seat ?? null
}
export const farmers = (s: State): number[] => living(s).filter((seat) => homeOf(s, seat) === "farm")
/** The Innkeeper the Tavern protects (The Village p. 12), or `null`. */
export const shelteredInnkeeper = (s: State): number | null => (s.immune ? occupant(s, "tavern") : null)

/** Notes what only `to` may read: the others read nothing, not even that it happened, since that alone would tell who acts at night. */
export function tell(ctx: Ctx, event: WerewolfEvent, to: readonly string[]): void {
  ctx.events.push({ event, to })
}
const idsOf = (s: State, seats: readonly number[]): string[] => s.seats.filter((_, seat) => seats.includes(seat))

export const isOver = (s: State): boolean => s.phase === "over"
export const isNight = (phase: Phase): phase is NightStep => (NIGHT_STEPS as readonly Phase[]).includes(phase)

/**
 * The seats that act in a step of the night, which may be nobody: a character in the middle, dead, or whose power is used. Such a step is still called (reading "Hiding who is still alive at night").
 */
export function actorsOf(s: State, phase: Phase = s.phase): number[] {
  const living = (role: RoleKey) => powerSeats(s, role)
  switch (phase) {
    case "thief":
      // The Harvest Festival's Thief may change cards with a player too (New Moon p. 14)
      return s.thief !== null && s.alive[s.thief] && (harvest(s) || s.middle.some((card) => roleOfCard(s, card) !== "thief")) ? [s.thief] : []
    case "cupid":
      return s.lovers.length === 0 || (harvest(s) && s.secret === null && living_(s).length > 2) ? living("cupid") : []
    case "sisters":
      return living("sister")
    case "brothers":
      return living("brother")
    case "wildChild":
      return s.model === null ? living("wildChild") : []
    case "wolfHound":
      return s.houndChose ? [] : living("wolfHound")
    case "actor":
      return s.aside.length > 0 ? living("actor") : []
    case "seer":
      return living("seer")
    case "fox":
      return s.foxLost ? [] : living("fox")
    case "defender":
      return living("defender")
    case "wolves":
      return livingWolves(s)
    case "bigBadWolf":
      return s.wolfFallen ? [] : living("bigBadWolf")
    case "infect":
      return s.cursedUsed || s.victim === null ? [] : living("cursedWolfFather")
    case "whiteWolf":
      return livingWolves(s).length > 1 ? living("whiteWerewolf") : []
    case "witch":
      return s.heal || s.poison ? living("witch") : []
    case "raven":
      return living("raven")
    case "pyromaniac":
      return s.pyroUsed ? [] : living("pyromaniac")
    case "piper":
      return living("piper").filter((piper) => living_(s).some((other) => other !== piper && !s.charmed[other]))
    default:
      return []
  }
}
const living_ = living

/** The steps of this night, in order: each of a character the table plays with, on the nights the rulebooks call it (rules spec of the expansions, "How a game goes"). */
export function stepsOf(s: State): NightStep[] {
  const first = s.night === 1
  const siblings = first || (s.options.siblingsWake === true && s.night >= 3 && s.night % 2 === 1)
  return NIGHT_STEPS.filter((phase) => {
    switch (phase) {
      case "thief":
      case "cupid":
        return first && has(s, phase)
      case "sisters":
      case "brothers":
        return siblings && has(s, phase)
      case "wildChild":
        return has(s, "wildChild") && (first || s.model === null)
      case "wolfHound":
        return has(s, "wolfHound") && (first || !s.houndChose)
      case "seer":
      case "wolves":
        return true
      case "bigBadWolf":
        return has(s, "bigBadWolf")
      case "infect":
        return has(s, "cursedWolfFather")
      case "whiteWolf":
        return has(s, "whiteWerewolf") && s.night % 2 === 0
      default:
        return has(s, phase)
    }
  })
}

/** How long a step with nobody to act lasts: drawn from the state without moving its stream, so that the same step always gets the same time (and `begin` stays harmless to call again). */
function idleSeconds(s: State): number {
  // A copy of the stream, read a little ahead by the night and the step: the state's own stream does not move
  const draw = restoreRng(s.rng)
  const skip = (s.night * NIGHT_STEPS.length + NIGHT_STEPS.indexOf(s.phase as NightStep)) % 17
  for (let i = 0; i < skip; i++) draw()
  return IDLE_SECONDS.min + Math.floor(draw() * (IDLE_SECONDS.max - IDLE_SECONDS.min + 1))
}

/** How long the step the game is on lasts. */
export function secondsOf(s: State): number {
  if (isNight(s.phase)) {
    if (s.phase === "wolves") return WOLVES_SECONDS
    return actorsOf(s).length === 0 ? idleSeconds(s) : NIGHT_SECONDS
  }
  switch (s.phase) {
    case "election":
    case "captain":
      return ELECTION_SECONDS
    case "debate":
      return Number(s.options.debateSeconds)
    case "vote":
      return VOTE_SECONDS
    case "chain":
      return CHAIN_SECONDS
    case "wall":
      return WALL_SECONDS
    case "pardon":
      return PARDON_SECONDS
    case "servant":
      return SERVANT_SECONDS
    case "over":
      return 0
    default:
      return LAST_WORD_SECONDS
  }
}

/** Starts the clock of the step the game is on at `at`; with no time known, it has none. */
export function clock(s: State, at: number | undefined): void {
  s.timer = at === undefined || s.phase === "over" ? null : startTimer(at, secondsOf(s))
}

/**
 * Who the game waits for: the voters who have not voted, the living who are not ready, the dead who have a last choice, the Bailiff. Nobody at night, nor in the Lord's and the Devoted Servant's moments: who acts
 * then is a secret, or may not act at all, and the clock ends those steps.
 */
export function waitingFor(s: State): string[] {
  switch (s.phase) {
    case "election":
    case "captain":
    case "vote": {
      // The Harvest Festival's Sheriff votes before the others (New Moon p. 14)
      const sheriff = sheriffFirst(s)
      return sheriff === null ? pendingSubmissions(s.votes, s.seats) : [s.seats[sheriff]!]
    }
    case "debate":
      return pendingSubmissions(s.ready, s.seats)
    case "wall":
      return pendingSubmissions(s.lines, s.seats)
    case "chain":
      return s.chooser === null ? [] : [s.seats[s.chooser]!]
    case "hunter":
      return [s.seats[s.shooters[0]!]!]
    case "succession":
      return [s.seats[s.successor!]!]
    case "captainSuccession":
      return [s.seats[s.captainSuccessor!]!]
    case "scapegoat":
      return [s.seats[s.scapegoat!]!]
    case "bailiff": {
      const bailiff = occupant(s, "bailiff")
      return bailiff === null ? [] : [s.seats[bailiff]!]
    }
    default:
      return []
  }
}

/** The seats that may vote in the village's vote: the living, but the revealed Idiot, the Schoolteacher and the players they forbid, and those the dead Scapegoat did not choose (New Moon pp. 24, 26; The Village p. 9). */
export function votersOf(s: State): number[] {
  const teacher = occupant(s, "school")
  return living(s).filter((seat) => seat !== s.idiot && seat !== teacher && !s.forbidden.includes(seat) && (s.voters === null || s.voters.includes(seat)))
}

/** Whom `voter` may vote against: another living player, never their lover (p. 6; New Moon p. 17), never the Innkeeper the Tavern protects (The Village p. 12). */
export function canAccuse(s: State, voter: number, target: number): boolean {
  return s.alive[target] === true && target !== voter && !lovesOf(s, voter, target) && target !== shelteredInnkeeper(s)
}

/** The Harvest Festival's Sheriff, while the others wait for their vote (New Moon p. 14), or `null`. */
export function sheriffFirst(s: State): number | null {
  if (!harvest(s) || s.phase !== "vote" || s.sheriff === null) return null
  const id = s.seats[s.sheriff]!
  return id in s.votes && (s.votes[id] === null || s.votes[id] === undefined) ? s.sheriff : null
}

/**
 * The Werewolves may point at a living player who is not a Werewolf, not their own lover (reading "Who the Werewolves may choose"), and not the Innkeeper the Tavern protects (The Village p. 12), unless the
 * Innkeeper is the last one they could choose (reading "The last guest of the Tavern"); with Lycanthropic Trance, not a player they mesmerized already, unless nobody else is left.
 */
export function canBite(s: State, wolf: number, target: number): boolean {
  if (s.alive[target] !== true || isWolf(s, target) || lovesOf(s, wolf, target)) return false
  // The Harvest Festival: a neighbour of one of the Werewolves only (New Moon p. 13)
  if (harvest(s) && !livingWolves(s).some((other) => neighbours(s, other).includes(target))) return false
  const innkeeper = shelteredInnkeeper(s)
  const prey = (other: number) => other !== innkeeper && !isWolf(s, other) && !lovesOf(s, wolf, other) && (!harvest(s) || livingWolves(s).some((w) => neighbours(s, w).includes(other)))
  // Lycanthropic Trance: a mesmerized player is not chosen again, while somebody else is left (New Moon p. 20)
  if (s.mesmerized[target] === true) return !living(s).some((other) => prey(other) && !s.mesmerized[other])
  if (target !== innkeeper) return true
  return !living(s).some(prey)
}

/** The two lovers belong to the two sides. */
function mixedLovers(s: State): boolean {
  const [a, b] = coupleOf(s)
  return a !== undefined && b !== undefined && isWolf(s, a) !== isWolf(s, b)
}

/**
 * Who won, or `null` while the game goes on (p. 18; Characters pp. 7, 19; New Moon p. 28; reading "Nobody left"): the Angel; nobody; the Piper once every other living player is charmed; a pair of lovers of the
 * two sides, last two alive; the White Werewolf, last one alive; the Villagers once no Werewolf, Piper or White Werewolf lives; the Werewolves once only Werewolves live, or with Lycanthropic Trance once one
 * Villager at most is not mesmerized.
 */
export function winnerOf(s: State): Winner | null {
  if (s.angelWon) return "angel"
  const alive = living(s)
  if (alive.length === 0) return "nobody"
  const piper = powerSeat(s, "piper")
  if (piper !== null && alive.every((seat) => seat === piper || s.charmed[seat])) return "piper"
  const [a, b] = coupleOf(s)
  if (mixedLovers(s) && alive.length === 2 && alive.includes(a!) && alive.includes(b!)) return "lovers"
  if (alive.length === 1 && roleOf(s, alive[0]!) === "whiteWerewolf") return "whiteWerewolf"
  const wolves = alive.filter((seat) => isWolf(s, seat)).length
  if (wolves === 0 && piper === null) return "villagers"
  // Once only Werewolves live, the Werewolves win; a White Werewolf among them has not won alone, and is not among the winners (reading "The White Werewolf among the last Werewolves")
  if (wolves === alive.length) return "werewolves"
  // Lycanthropic Trance: the Werewolves win once they mesmerized the second-to-last Villager (New Moon p. 20)
  if (s.mesmerized.length > 0 && wolves > 0 && alive.filter((seat) => !isWolf(s, seat) && !s.mesmerized[seat]).length <= 1) return "werewolves"
  return null
}

/**
 * The seats that won: the loner or the side, but a lover of a pair of the two sides, who wins only with the other lover (p. 18), and the loners, who never win with a side; the Prejudiced Manipulator who won
 * during the game too (Characters p. 15).
 */
export function winnersOf(s: State): number[] {
  const winner = s.winner
  const solo = [...s.solo]
  if (winner === null || winner === "nobody") return solo
  const loner = (role: RoleKey) => s.seats.flatMap((_, seat) => (roleOf(s, seat) === role ? [seat] : []))
  if (winner === "angel" || winner === "piper" || winner === "whiteWerewolf") return [...new Set([...loner(winner), ...solo])]
  if (winner === "lovers") return [...new Set([...coupleOf(s), ...solo])]
  const mixed = mixedLovers(s)
  const side = s.seats.flatMap((_, seat) => {
    if (mixed && coupleOf(s).includes(seat)) return []
    const role = roleOf(s, seat)
    if (role === "whiteWerewolf" || role === "piper" || (role === "manipulator" && !s.infected[seat])) return []
    if (role === "angel" && !s.lovers.includes(seat) && s.day < 2) return []
    return (winner === "werewolves") === isWolf(s, seat) ? [seat] : []
  })
  return [...new Set([...side, ...solo])]
}

/** How far the game has come: the share of the players who died, of those who may (a side keeps one at least). */
export function progress(s: State): number {
  if (isOver(s)) return 100
  const dead = s.alive.filter((alive) => !alive).length
  return Math.min(99, Math.round((dead / Math.max(1, s.seats.length - 2)) * 100))
}

// --- Moving on

/** The game goes to `phase`: what the step collects is opened, and its clock starts at `at`. */
export function enter(ctx: Ctx, phase: Phase, at: number | undefined): void {
  const { s } = ctx
  s.phase = phase
  s.picks = phase === "wolves" ? openSubmissions(livingWolves(s).map((seat) => s.seats[seat]!)) : {}
  const voters = phase === "election" ? living(s).filter((seat) => seat !== s.idiot) : phase === "captain" ? farmers(s) : phase === "vote" ? votersOf(s) : []
  s.votes = openSubmissions(voters.map((seat) => s.seats[seat]!))
  s.ready = phase === "debate" ? openSubmissions(livingIds(s)) : {}
  s.lines = phase === "wall" ? openSubmissions(livingIds(s)) : {}
  if (phase !== "wolves") s.spied = false
  clock(s, at)
}

/** A night begins with its first step (p. 11): what the night before chose is forgotten, the Actor's card too (Characters p. 10). */
export function startNight(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  s.night += 1
  s.victim = null
  s.caught = false
  s.spied = false
  s.second = null
  s.betrayed = null
  s.healed = false
  s.poisoned = null
  s.lastShielded = s.shielded
  s.shielded = null
  s.infecting = null
  s.burning = null
  s.acting = null
  noteEvent(ctx, { type: "night", night: s.night })
  enter(ctx, stepsOf(s)[0]!, at)
}

/** The step of the night is over: the next one, or the morning, or the end when the night decided the game. */
export function nextNightStep(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  // A night may end the game before the morning: the Cursed Wolf-Father infected the last player who was not a Werewolf
  const winner = winnerOf(s)
  if (winner !== null) return finish(ctx, winner)
  const steps = stepsOf(s)
  const next = steps[steps.indexOf(s.phase as NightStep) + 1]
  if (next) enter(ctx, next, at)
  else dawn(ctx, at)
}

/**
 * The Werewolves' step ends (reading "How the Werewolves agree on a victim"): the victim is the player most of them point at; a tie is no decision, and nobody dies (p. 19); when none of them pointed at all, a victim is
 * drawn among the players they may choose. A Little Girl who spied may be caught.
 */
export function endWolves(ctx: Ctx): void {
  const { s } = ctx
  const wolves = livingWolves(s)
  const counts = new Map<number, number>()
  for (const seat of wolves) {
    const target = s.picks[s.seats[seat]!]
    if (target !== null && target !== undefined) counts.set(target, (counts.get(target) ?? 0) + 1)
  }
  let victim: number | null = null
  const best = Math.max(0, ...counts.values())
  const top = s.seats.flatMap((_, seat) => (best > 0 && counts.get(seat) === best ? [seat] : []))
  if (top.length === 1) victim = top[0]!
  else if (counts.size === 0 && wolves.length > 0) {
    // Nobody pointed at all: the Werewolves are away, and the night still has its victim, drawn among the players they may choose
    const prey = living(s).filter((seat) => wolves.some((wolf) => canBite(s, wolf, seat)))
    if (prey.length > 0) victim = anyOf(ctx, prey)
  }
  const wolfIds = idsOf(s, wolves)
  if (wolves.length > 0) tell(ctx, { type: "victim", seat: victim }, wolfIds)
  const girl = powerSeat(s, "littleGirl")
  if (s.spied && girl !== null && ctx.rng() * CAUGHT_ONE_IN < 1) {
    victim = girl
    s.caught = true
    tell(ctx, { type: "caught", seat: girl }, s.seats.filter((id, seat) => seat === girl || wolfIds.includes(id)))
  }
  s.victim = victim
  s.picks = {}
  s.spied = false
}

/** Lycanthropic Trance: the Werewolves' victim is not killed but loses every power, and only they and the victim know it (New Moon p. 20). */
function mesmerize(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (s.mesmerized[seat]) return
  s.mesmerized[seat] = true
  tell(ctx, { type: "mesmerized", seat }, idsOf(s, [seat, ...livingWolves(s)]))
}

/** The Werewolves attack `seat`: the Defender's protection, then the Elder's first life, keep them alive (New Moon pp. 25, 27). Whether they die. */
function attacked(s: State, seat: number): boolean {
  if (s.shielded === seat) return false
  if (hasPower(s, seat, "elder") && !s.elderHit) {
    s.elderHit = true
    return false
  }
  return true
}

/**
 * The village wakes (p. 15): the fire, the night's dead (the Werewolves' victims but those protected, healed or infected, the White Werewolf's, the poisoned, the Werewolf the Knight wounded the night before), then
 * the bear and the Raven's poster, then their last words, then the morning (Characters pp. 9, 14; The Village pp. 16–17).
 */
export function dawn(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  s.day += 1
  s.forbidden = []
  noteEvent(ctx, { type: "day", day: s.day })
  const dead: { seat: number; how: "wolves" | "poison" | "other"; cause: Cause }[] = []
  const add = (seat: number, how: "wolves" | "poison" | "other", cause: Cause) => {
    if (!dead.some((entry) => entry.seat === seat)) dead.push({ seat, how, cause })
  }
  let victim = s.victim
  if (s.burning !== null) {
    const seat = s.burning
    const building = s.homes[seat]!
    s.homes[seat] = VAGABOND
    s.used[seat] = false
    noteEvent(ctx, { type: "fire", seat, building })
    if (victim === seat && !s.caught) {
      // The victim flees the flames; the first Werewolf at the right of the building dies in the fire (The Village p. 16)
      victim = null
      const wolf = nextLiving(s, seat, -1, (other) => isWolf(s, other))
      if (wolf !== null) add(wolf, "other", "fire")
    }
  }
  if (s.wounded !== null && s.alive[s.wounded]) add(s.wounded, "other", "disease")
  s.wounded = null
  const bitten: number[] = []
  if (victim !== null && (s.caught || (!s.healed && attacked(s, victim)))) bitten.push(victim)
  if (s.second !== null && attacked(s, s.second)) bitten.push(s.second)
  for (const seat of bitten) {
    if (s.mesmerized.length === 0) add(seat, "wolves", "night")
    else mesmerize(ctx, seat)
  }
  if (s.betrayed !== null && s.shielded !== s.betrayed) add(s.betrayed, "other", "night")
  if (s.poisoned !== null) add(s.poisoned, "poison", "night")
  // A night of the trance with no death is calm to the village, whoever the Werewolves mesmerized
  if (dead.length === 0) noteEvent(ctx, { type: "calm" })
  for (const { seat, how, cause } of dead) {
    // The Knight's rusty sword: the first Werewolf at their left dies at the next dawn (Characters p. 9)
    if (how === "wolves" && hasPower(s, seat, "knight")) s.wounded = nextLiving(s, seat, 1, (other) => isWolf(s, other))
    kill(ctx, seat, cause, how === "poison")
  }
  const tamer = powerSeat(s, "bearTamer")
  if (tamer !== null && (s.infected[tamer] || neighbours(s, tamer).some((other) => isWolf(s, other)))) noteEvent(ctx, { type: "growl" })
  if (s.raven !== null) {
    if (s.alive[s.raven]) noteEvent(ctx, { type: "poster", seat: s.raven })
    else s.raven = null
  }
  s.victim = null
  s.caught = false
  s.second = null
  s.betrayed = null
  s.healed = false
  s.poisoned = null
  s.burning = null
  s.infecting = null
  s.after = "morning"
  settle(ctx, at)
}

/**
 * `seat` dies and their card is revealed; what follows: a Hunter will shoot, a Sheriff or a Captain will name a successor, the Elder killed by the village takes the Villagers' powers, the Wild Child's model sets
 * them free, a building is left empty, the Angel wins, a lover takes the other along (pp. 5, 6, 9, 15; New Moon p. 25; Characters pp. 7, 16; The Village p. 5).
 */
export function kill(ctx: Ctx, seat: number, cause: Cause, poisoned = false): void {
  const { s } = ctx
  if (!s.alive[seat]) return
  const hunter = hasPower(s, seat, "hunter")
  const elder = hasPower(s, seat, "elder")
  const angel = roleOf(s, seat) === "angel" && !s.lovers.includes(seat) && s.day <= 2 && (s.night === 0 || (s.night === 1 && cause !== "lynch" && cause !== "shot" && cause !== "razor"))
  s.alive[seat] = false
  s.lastDead = seat
  noteEvent(ctx, { type: "death", seat, card: faceOf(s, s.held[seat]!), ...(s.duo.length > 0 ? { second: faceOf(s, s.duo[seat]!) } : {}), cause })
  if (hunter) s.shooters.push(seat)
  if (s.sheriff === seat) {
    s.sheriff = null
    s.successor = seat
  }
  if (s.captain === seat) {
    s.captain = null
    if (farmers(s).length > 0) s.captainSuccessor = seat
  }
  if (elder && !s.disgrace && (cause === "lynch" || cause === "shot" || poisoned)) {
    s.disgrace = true
    noteEvent(ctx, { type: "disgrace" })
  }
  const role = roleOf(s, seat)
  if (isWolf(s, seat) || role === "wildChild" || role === "wolfHound") s.wolfFallen = true
  if (s.model === seat) {
    const child = holderOf(s, "wildChild")
    if (child !== null && s.alive[child] && !s.turned[child]) {
      s.turned[child] = true
      tell(ctx, { type: "turned", seat: child }, idsOf(s, [child, ...livingWolves(s)]))
    }
  }
  if (village(s) && s.homes[seat]! >= 0) {
    s.vacant.push(s.homes[seat]!)
    s.homes[seat] = VAGABOND
  }
  if (angel) s.angelWon = true
  // A death of grief takes nobody else along: the Secret Lover's death takes the Deceitful Lover, never the Jilted one (New Moon p. 16)
  if (cause !== "grief" || s.secret === null) for (const other of griefOf(s, seat)) kill(ctx, other, "grief")
  // Lycanthropic Trance: a mesmerized player lynched takes every other mesmerized player along (New Moon p. 20)
  if (cause === "lynch" && s.mesmerized[seat]) for (const other of living(s).filter((other) => s.mesmerized[other])) kill(ctx, other, "trance")
}

/** The Prejudiced Manipulator wins once every player of the other group is dead, and leaves the game (Characters p. 15); infected, they are a simple Werewolf. */
function manipulatorWins(ctx: Ctx): void {
  const { s } = ctx
  if (s.groups.length === 0) return
  for (const seat of living(s)) {
    if (roleOf(s, seat) !== "manipulator" || s.infected[seat]) continue
    const others = s.seats.flatMap((_, other) => (s.groups[other] !== s.groups[seat] ? [other] : []))
    if (others.length > 0 && others.every((other) => !s.alive[other])) {
      s.solo.push(seat)
      noteEvent(ctx, { type: "solo", seat })
      kill(ctx, seat, "left")
    }
  }
}

/**
 * The deaths of the moment are told: the Manipulator may win, the Hunters shoot, then the game ends or the dead name their successors and the Scapegoat chooses, then the game goes on where it was going: the
 * Judge's second vote or (after the Writing on the Wall) the night after a vote, the debate after the Barber, and in the morning the Bailiff, the election of the Sheriff, the Farmers' Captain and the debate.
 */
export function settle(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  manipulatorWins(ctx)
  if (s.shooters.length > 0) return enter(ctx, "hunter", at)
  const winner = winnerOf(s)
  if (winner !== null) return finish(ctx, winner)
  if (s.successor !== null) return enter(ctx, "succession", at)
  if (s.captainSuccessor !== null) return enter(ctx, "captainSuccession", at)
  if (s.scapegoat !== null) return enter(ctx, "scapegoat", at)
  if (s.after === "night") {
    if (s.judgeCalled) {
      s.judgeCalled = false
      s.judgeUsed = true
      noteEvent(ctx, { type: "judge" })
      return toVote(ctx, at)
    }
    if (s.options.wall === true && s.wallDay < s.day) {
      s.wallDay = s.day
      return enter(ctx, "wall", at)
    }
    return startNight(ctx, at)
  }
  if (s.after === "debate") return enter(ctx, "debate", at)
  if (s.vacant.length > 0) {
    if (occupant(s, "bailiff") !== null && living(s).some((seat) => isVagabond(s, seat))) return enter(ctx, "bailiff", at)
    // Nobody gives the empty houses (The Village p. 13)
    s.vacant = []
  }
  if (!s.elected && s.options.sheriff === true && s.sheriff === null && !s.sheriffGone) return enter(ctx, "election", at)
  if (!s.captainElected && village(s) && s.day >= 2 && s.captain === null) {
    const farms = farmers(s)
    if (farms.length > 1) return enter(ctx, "captain", at)
    s.captainElected = true
    if (farms.length === 1) {
      s.captain = farms[0]!
      noteEvent(ctx, { type: "captain", seat: s.captain, by: "election" })
    }
  }
  enter(ctx, "debate", at)
}

export function finish(ctx: Ctx, winner: Winner): void {
  const { s } = ctx
  s.phase = "over"
  s.winner = winner
  s.timer = null
  s.picks = {}
  s.votes = {}
  s.ready = {}
  s.shooters = []
  s.successor = null
  s.captainSuccessor = null
  s.scapegoat = null
  s.condemned = null
  noteEvent(ctx, { type: "end", winner })
}

/** A seat at random among `seats`, from the stream of the game. */
export function anyOf(ctx: Ctx, seats: readonly number[]): number {
  return seats[Math.floor(ctx.rng() * seats.length)]!
}

/** The votes by seat, `NOBODY` for none and for who may not vote. */
const votesBySeat = (s: State): number[] => s.seats.map((id) => s.votes[id] ?? NOBODY)

/** The election of the Sheriff, or of the Farmers' Captain, ends: the player with the most votes, a tie (or no vote at all) settled at random (reading "When the Sheriff is elected"); then the morning goes on. */
export function endElection(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const captain = s.phase === "captain"
  const votes = votesBySeat(s)
  const pool = captain ? farmers(s) : living(s)
  const counts = s.seats.map((_, seat) => votes.filter((target) => target === seat).length)
  const best = Math.max(...pool.map((seat) => counts[seat]!))
  const chosen = anyOf(ctx, pool.filter((seat) => counts[seat] === best))
  noteEvent(ctx, { type: "votes", kind: captain ? "captain" : "election", votes, chosen })
  if (captain) {
    s.captain = chosen
    s.captainElected = true
    noteEvent(ctx, { type: "captain", seat: chosen, by: "election" })
  } else {
    s.sheriff = chosen
    s.elected = true
    noteEvent(ctx, { type: "sheriff", seat: chosen, by: "election" })
  }
  s.after = "morning"
  settle(ctx, at)
}

/**
 * The vote ends (pp. 9, 17): each vote counts one, the Sheriff's and the Farmers' Captain's one more (reading "The Farmers' Captain"), and the Raven's poster gives two against its player (The Village p. 17); the
 * player with the most is condemned. A tie condemns the Scapegoat (New Moon p. 26), or nobody without one. The Innkeeper whose vote condemns loses the Tavern's protection (The Village p. 12).
 */
export function endVote(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const votes = votesBySeat(s)
  const counts = s.seats.map(() => 0)
  votes.forEach((target, voter) => {
    if (target !== NOBODY) counts[target]! += 1 + (voter === s.sheriff ? 1 : 0) + (voter === s.captain ? 1 : 0)
  })
  if (s.raven !== null && s.alive[s.raven]) counts[s.raven]! += 2
  const best = Math.max(...counts)
  const top = counts.flatMap((count, seat) => (count === best ? [seat] : []))
  let chosen = best > 0 && top.length === 1 ? top[0]! : null
  let goat = best > 0 && top.length > 1 && !harvest(s) ? powerSeat(s, "scapegoat") : null
  if (goat !== null) chosen = goat
  // The Harvest Festival's Scapegoat dies in the place of a neighbour the village condemns, and no longer for a tie (New Moon p. 14)
  const harvestGoat = harvest(s) ? powerSeat(s, "scapegoat") : null
  if (chosen !== null && harvestGoat !== null && neighbours(s, harvestGoat).includes(chosen)) chosen = goat = harvestGoat
  noteEvent(ctx, { type: "votes", kind: "lynch", votes, chosen })
  const innkeeper = shelteredInnkeeper(s)
  if (innkeeper !== null && chosen !== null && votes[innkeeper] === chosen) s.immune = false
  verdict(ctx, chosen, goat, at)
}

/** The village has chosen `chosen`, or nobody: the poster comes down, the Scapegoat's choice ends, and the player is condemned. */
function verdict(ctx: Ctx, chosen: number | null, goat: number | null, at: number | undefined): void {
  const { s } = ctx
  s.raven = null
  // The Scapegoat's choice held for this vote (and the Judge's second one); a Scapegoat who dies now chooses anew
  if (!s.judgeCalled) s.voters = null
  s.standing = []
  s.chooser = null
  if (chosen === null) {
    s.after = "night"
    return settle(ctx, at)
  }
  if (goat !== null) s.scapegoat = goat
  condemn(ctx, chosen, at)
}

/** The village votes: the usual vote, or the chain of "It surely isn't him!". */
export function toVote(ctx: Ctx, at: number | undefined): void {
  if (ctx.s.options.chain === true) return startChain(ctx, at)
  enter(ctx, "vote", at)
}

/**
 * "It surely isn't him!" (New Moon p. 9; reading "Which variants of New Moon"): every living player stands but the Innkeeper the Tavern protects, whom nobody may condemn; the player at the left of the last one
 * who died (or a player drawn, before anybody died) clears another, who sits down and clears the next, until one is left standing: the village's choice. Clearing is no vote: the Sheriff's, the Captain's and
 * the Raven's extra votes, the Scapegoat's tie, the Schoolteacher's and the Scapegoat's bans and the Idiot's lost vote play no part in it.
 */
export function startChain(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const innkeeper = shelteredInnkeeper(s)
  s.standing = living(s).filter((seat) => seat !== innkeeper)
  if (s.standing.length <= 1) return verdict(ctx, s.standing[0] ?? null, null, at)
  const left = s.lastDead === null ? null : nextLiving(s, s.lastDead, 1)
  s.chooser = left ?? anyOf(ctx, living(s))
  enter(ctx, "chain", at)
}

/** The chooser clears `seat`, who sits down and clears the next; the last one standing is condemned. */
export function clearNow(ctx: Ctx, seat: number, at: number | undefined): void {
  const { s } = ctx
  noteEvent(ctx, { type: "cleared", seat, by: s.chooser! })
  s.standing = s.standing.filter((other) => other !== seat)
  if (s.standing.length === 1) return verdict(ctx, s.standing[0]!, null, at)
  s.chooser = seat
  clock(s, at)
}

/** The lines of the wall are read in a random order, with nobody's name (New Moon p. 10); then the night falls. */
export function readWall(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const lines = s.seats.flatMap((id) => (s.lines[id] ? [s.lines[id]!] : []))
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(ctx.rng() * (i + 1))
    ;[lines[i], lines[j]] = [lines[j]!, lines[i]!]
  }
  s.lines = {}
  noteEvent(ctx, { type: "wall", lines })
  startNight(ctx, at)
}

/**
 * The village condemns `seat`: the Village Idiot is revealed and spared (New Moon p. 24); else the Lord may pardon, then the Devoted Servant may take the card, then the player dies (The Village p. 14, Characters
 * p. 11).
 */
export function condemn(ctx: Ctx, seat: number, at: number | undefined): void {
  const { s } = ctx
  if (s.idiot === null && hasPower(s, seat, "villageIdiot")) {
    s.idiot = seat
    s.scapegoat = null
    noteEvent(ctx, { type: "idiot", seat, card: faceOf(s, s.held[seat]!) })
    if (s.sheriff === seat) {
      s.sheriff = null
      s.sheriffGone = true
    }
    s.after = "night"
    return settle(ctx, at)
  }
  s.condemned = seat
  s.pleaded = false
  const lord = occupant(s, "manor")
  if (lord !== null && !s.used[lord]) return enter(ctx, "pardon", at)
  toServant(ctx, at)
}

/** After the Lord: the Devoted Servant's moment, which comes whether a Servant plays or not (reading "The Devoted Servant's moment"), or the death. */
export function toServant(ctx: Ctx, at: number | undefined): void {
  if (has(ctx.s, "servant")) return enter(ctx, "servant", at)
  execute(ctx, at)
}

/** The condemned player dies; the Scapegoat who died for a tie chooses who votes tomorrow (New Moon p. 26). */
export function execute(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const seat = s.condemned!
  s.condemned = null
  s.pleaded = false
  kill(ctx, seat, "lynch")
  if (s.scapegoat !== seat) s.scapegoat = null
  s.after = "night"
  settle(ctx, at)
}

/** The Lord pardons the condemned player, or not; the pardoned player keeps their card hidden (The Village p. 14). */
export function pardonNow(ctx: Ctx, pardon: boolean, at: number | undefined): void {
  const { s } = ctx
  if (!pardon) return toServant(ctx, at)
  const lord = occupant(s, "manor")!
  s.used[lord] = true
  noteEvent(ctx, { type: "pardoned", seat: s.condemned! })
  s.condemned = null
  s.pleaded = false
  s.scapegoat = null
  s.after = "night"
  settle(ctx, at)
}

/** The first Hunter who has to shoot shoots `target`, or nobody; then the deaths are settled again. */
export function shootNow(ctx: Ctx, target: number | null, at: number | undefined): void {
  const { s } = ctx
  const hunter = s.shooters.shift()!
  noteEvent(ctx, { type: "shot", seat: hunter, target })
  if (target !== null) kill(ctx, target, "shot")
  settle(ctx, at)
}

/** The dead Sheriff names `target`; then the game goes on. */
export function nameNow(ctx: Ctx, target: number, at: number | undefined): void {
  const { s } = ctx
  s.sheriff = target
  s.successor = null
  noteEvent(ctx, { type: "sheriff", seat: target, by: "succession" })
  settle(ctx, at)
}

/** The dead Captain names a living Farmer (The Village p. 6); then the game goes on. */
export function nameCaptainNow(ctx: Ctx, target: number, at: number | undefined): void {
  const { s } = ctx
  s.captain = target
  s.captainSuccessor = null
  noteEvent(ctx, { type: "captain", seat: target, by: "succession" })
  settle(ctx, at)
}

/** The dead Scapegoat chooses who votes tomorrow, or gives it up (`null`: everybody votes). */
export function chooseNow(ctx: Ctx, voters: number[] | null, at: number | undefined): void {
  const { s } = ctx
  s.scapegoat = null
  s.voters = voters
  if (voters !== null) noteEvent(ctx, { type: "voters", seats: [...voters] })
  settle(ctx, at)
}

/** The Bailiff gives the first empty building to `target`, a Vagabond, or leaves it empty for good (`null`) (The Village p. 13); then the next, or the morning goes on. */
export function lodgeNow(ctx: Ctx, target: number | null, at: number | undefined): void {
  const { s } = ctx
  const building = s.vacant.shift()!
  if (target !== null) {
    s.homes[target] = building
    s.used[target] = false
    noteEvent(ctx, { type: "lodged", seat: target, building })
  }
  if (s.vacant.length > 0 && living(s).some((seat) => isVagabond(s, seat))) return enter(ctx, "bailiff", at)
  s.vacant = []
  settle(ctx, at)
}
