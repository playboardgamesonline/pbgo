import { closeStep, noteEvent, restoreRng, openStep, openSubmissions, pendingSubmissions, type StepContext, startTimer } from "@pbgo/engine-kit"
import { ROLE_KEYS, type RoleKey, type Winner, sideOf } from "./roles"
import { type Cause, type Face, NIGHT_STEPS, NOBODY, type NightStep, type Phase, type State, type WerewolfEvent } from "./types"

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
/** A step of the night with nobody to act lasts between these, drawn for each step (reading "Hiding who is still alive at night"). */
export const IDLE_SECONDS = { min: 5, max: 12 } as const
/** The Little Girl is caught one night in this many that she spies (reading "Spying online"). */
export const CAUGHT_ONE_IN = 4

// --- Reading the state

export const roleOfCard = (s: State, card: number): RoleKey => ROLE_KEYS[s.cards[card]!]!
export const roleOf = (s: State, seat: number): RoleKey => roleOfCard(s, s.held[seat]!)
export const faceOf = (s: State, card: number): Face => ({ id: s.ids[card]!, type: roleOfCard(s, card) })
export const isWolf = (s: State, seat: number): boolean => roleOf(s, seat) === "werewolf"
export const living = (s: State): number[] => s.seats.flatMap((_, seat) => (s.alive[seat] ? [seat] : []))
export const livingIds = (s: State): string[] => living(s).map((seat) => s.seats[seat]!)
export const livingWolves = (s: State): number[] => living(s).filter((seat) => isWolf(s, seat))

/** The seat that holds the character `role`, alive or not, or `null` when it is in the middle or not played. */
export function holderOf(s: State, role: RoleKey): number | null {
  const seat = s.held.findIndex((card) => roleOfCard(s, card) === role)
  return seat < 0 ? null : seat
}

/** The other lover of `seat`, or `null`. */
export function partnerOf(s: State, seat: number): number | null {
  if (s.lovers.length !== 2 || !s.lovers.includes(seat)) return null
  return s.lovers[0] === seat ? s.lovers[1]! : s.lovers[0]!
}

/** Notes what only `to` may read: the others read nothing, not even that it happened, since that alone would tell who acts at night. */
export function tell(ctx: Ctx, event: WerewolfEvent, to: readonly string[]): void {
  ctx.events.push({ event, to })
}

export const isOver = (s: State): boolean => s.phase === "over"
export const isNight = (phase: Phase): phase is NightStep => (NIGHT_STEPS as readonly Phase[]).includes(phase)

/**
 * The seats that act in a step of the night, which may be nobody: a character in the middle, dead, or a Witch with no potion left. Such a step is still called (reading "Hiding who is still alive at night").
 */
export function actorsOf(s: State, phase: Phase = s.phase): number[] {
  const alive = (seat: number | null): number[] => (seat !== null && s.alive[seat] ? [seat] : [])
  switch (phase) {
    case "thief":
      return s.thief !== null && s.middle.some((card) => roleOfCard(s, card) !== "thief") ? alive(s.thief) : []
    case "cupid":
      return s.lovers.length === 0 ? alive(holderOf(s, "cupid")) : []
    case "seer":
      return alive(holderOf(s, "seer"))
    case "wolves":
      return livingWolves(s)
    case "witch":
      return s.heal || s.poison ? alive(holderOf(s, "witch")) : []
    default:
      return []
  }
}

/** The steps of this night, in order: the Thief and Cupid on the first night only, and each special character only when the table plays with it (p. 12). */
export function stepsOf(s: State): NightStep[] {
  return NIGHT_STEPS.filter((phase) => {
    if (phase === "thief" || phase === "cupid") return s.night === 1 && s.options[phase] === true
    if (phase === "witch") return s.options.witch === true
    return true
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
  switch (s.phase) {
    case "thief":
    case "cupid":
    case "seer":
    case "witch":
      return actorsOf(s).length === 0 ? idleSeconds(s) : NIGHT_SECONDS
    case "wolves":
      return WOLVES_SECONDS
    case "election":
      return ELECTION_SECONDS
    case "debate":
      return Number(s.options.debateSeconds)
    case "vote":
      return VOTE_SECONDS
    case "hunter":
    case "succession":
      return LAST_WORD_SECONDS
    case "over":
      return 0
  }
}

/** Starts the clock of the step the game is on at `at`; with no time known, it has none. */
export function clock(s: State, at: number | undefined): void {
  s.timer = at === undefined || s.phase === "over" ? null : startTimer(at, secondsOf(s))
}

/** Who the game waits for: the living who have not voted or are not ready, the dead Hunter, the dead Sheriff. Nobody at night: who acts then is a secret, and the clock ends each step. */
export function waitingFor(s: State): string[] {
  switch (s.phase) {
    case "election":
    case "vote":
      return pendingSubmissions(s.votes, s.seats)
    case "debate":
      return pendingSubmissions(s.ready, s.seats)
    case "hunter":
      return [s.seats[s.shooters[0]!]!]
    case "succession":
      return [s.seats[s.successor!]!]
    default:
      return []
  }
}

/** Who won, once nobody is left of a side, or `null` while the game goes on (p. 18, readings "Nobody left"). */
export function winnerOf(s: State): Winner | null {
  const alive = living(s)
  if (alive.length === 0) return "nobody"
  const [a, b] = s.lovers
  const mixed = a !== undefined && b !== undefined && sideOf(roleOf(s, a)) !== sideOf(roleOf(s, b))
  if (mixed && alive.length === 2 && alive.includes(a) && alive.includes(b)) return "lovers"
  const wolves = alive.filter((seat) => isWolf(s, seat)).length
  if (wolves === 0) return "villagers"
  if (wolves === alive.length) return "werewolves"
  return null
}

/** The seats that won: the side, but a lover of a pair of the two sides, who wins only with the other lover (p. 18). */
export function winnersOf(s: State): number[] {
  const winner = s.winner
  if (winner === null || winner === "nobody") return []
  if (winner === "lovers") return [...s.lovers]
  const [a, b] = s.lovers
  const mixed = a !== undefined && b !== undefined && sideOf(roleOf(s, a)) !== sideOf(roleOf(s, b))
  return s.seats.flatMap((_, seat) => (sideOf(roleOf(s, seat)) === winner && !(mixed && s.lovers.includes(seat)) ? [seat] : []))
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
  s.votes = phase === "election" || phase === "vote" ? openSubmissions(livingIds(s)) : {}
  s.ready = phase === "debate" ? openSubmissions(livingIds(s)) : {}
  if (phase !== "wolves") s.spied = false
  clock(s, at)
}

/** A night begins with its first step (p. 11). */
export function startNight(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  s.night += 1
  s.victim = null
  s.healed = false
  s.poisoned = null
  noteEvent(ctx, { type: "night", night: s.night })
  enter(ctx, stepsOf(s)[0]!, at)
}

/** The step of the night is over: the next one, or the morning. */
export function nextNightStep(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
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
  else if (counts.size === 0) {
    // Nobody pointed at all: the Werewolves are away, and the night still has its victim, drawn among the players they may choose
    const prey = living(s).filter((seat) => !isWolf(s, seat) && wolves.some((wolf) => partnerOf(s, wolf) !== seat))
    if (prey.length > 0) victim = anyOf(ctx, prey)
  }
  const wolfIds = wolves.map((seat) => s.seats[seat]!)
  tell(ctx, { type: "victim", seat: victim }, wolfIds)
  const girl = holderOf(s, "littleGirl")
  if (s.spied && girl !== null && s.alive[girl] && ctx.rng() * CAUGHT_ONE_IN < 1) {
    victim = girl
    tell(ctx, { type: "caught", seat: girl }, s.seats.filter((id, seat) => seat === girl || wolfIds.includes(id)))
  }
  s.victim = victim
  s.picks = {}
  s.spied = false
}

/** The village wakes: the night's dead are revealed (p. 15), then their last words, then the election or the debate. */
export function dawn(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  s.day += 1
  noteEvent(ctx, { type: "day", day: s.day })
  const dead: number[] = []
  if (s.victim !== null && !s.healed) dead.push(s.victim)
  if (s.poisoned !== null && !dead.includes(s.poisoned)) dead.push(s.poisoned)
  if (dead.length === 0) noteEvent(ctx, { type: "calm" })
  for (const seat of dead) kill(ctx, seat, "night")
  s.victim = null
  s.healed = false
  s.poisoned = null
  s.after = "morning"
  settle(ctx, at)
}

/** `seat` dies and their card is revealed; a Hunter will shoot, a Sheriff will name a successor, a lover takes the other along (pp. 5, 6, 9, 15). */
export function kill(ctx: Ctx, seat: number, cause: Cause): void {
  const { s } = ctx
  if (!s.alive[seat]) return
  s.alive[seat] = false
  noteEvent(ctx, { type: "death", seat, card: faceOf(s, s.held[seat]!), cause })
  if (roleOf(s, seat) === "hunter") s.shooters.push(seat)
  if (s.sheriff === seat) {
    s.sheriff = null
    s.successor = seat
  }
  const partner = partnerOf(s, seat)
  if (partner !== null) kill(ctx, partner, "grief")
}

/** The deaths of the moment are told: the Hunters shoot, then the game ends or the Sheriff names a successor, then the game goes on where it was going. */
export function settle(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (s.shooters.length > 0) return enter(ctx, "hunter", at)
  const winner = winnerOf(s)
  if (winner !== null) return finish(ctx, winner)
  if (s.successor !== null) return enter(ctx, "succession", at)
  if (s.after === "night") return startNight(ctx, at)
  enter(ctx, s.day === 1 && s.options.sheriff === true && s.sheriff === null ? "election" : "debate", at)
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
  noteEvent(ctx, { type: "end", winner })
}

/** A seat at random among `seats`, from the stream of the game. */
export function anyOf(ctx: Ctx, seats: readonly number[]): number {
  return seats[Math.floor(ctx.rng() * seats.length)]!
}

/** The votes by seat, `NOBODY` for none and for the dead. */
const votesBySeat = (s: State): number[] => s.seats.map((id) => s.votes[id] ?? NOBODY)

/** The election ends: the player with the most votes is Sheriff, a tie (or no vote at all) settled at random (reading "When the Sheriff is elected"); then the debate. */
export function endElection(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const votes = votesBySeat(s)
  const counts = s.seats.map((_, seat) => votes.filter((target) => target === seat).length)
  const best = Math.max(...living(s).map((seat) => counts[seat]!))
  const tied = living(s).filter((seat) => counts[seat] === best)
  const sheriff = anyOf(ctx, tied)
  s.sheriff = sheriff
  noteEvent(ctx, { type: "votes", kind: "election", votes, chosen: sheriff })
  noteEvent(ctx, { type: "sheriff", seat: sheriff, by: "election" })
  enter(ctx, "debate", at)
}

/** The vote ends: the player with the most votes, the Sheriff's counting twice, is eliminated; a tie eliminates nobody (pp. 9, 17). Then the night, once the deaths are settled. */
export function endVote(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const votes = votesBySeat(s)
  const counts = s.seats.map(() => 0)
  votes.forEach((target, voter) => {
    if (target !== NOBODY) counts[target]! += voter === s.sheriff ? 2 : 1
  })
  const best = Math.max(...counts)
  const top = counts.flatMap((count, seat) => (count === best ? [seat] : []))
  const chosen = best > 0 && top.length === 1 ? top[0]! : null
  noteEvent(ctx, { type: "votes", kind: "lynch", votes, chosen })
  if (chosen !== null) kill(ctx, chosen, "lynch")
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
