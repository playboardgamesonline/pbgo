import { EngineError, allSubmitted, isSystemAction, submit } from "@pbgo/engine-kit"
import {
  type Ctx,
  actorsOf,
  anyOf,
  close,
  endElection,
  endVote,
  endWolves,
  enter,
  faceOf,
  holderOf,
  isWolf,
  living,
  livingWolves,
  nameNow,
  nextNightStep,
  open,
  partnerOf,
  roleOfCard,
  shootNow,
  tell,
} from "./machine"
import { type Action, NOBODY, type Phase, type State, TIMEOUT, type WerewolfStep } from "./types"

/**
 * The actions of the players and of the clock: each checks what the player may do now, then moves the game on (`machine.ts`). A refusal is an `EngineError` with a code; the game's own codes are in `ERROR_CODES`
 * of the binding.
 */

/** The seat of `playerId`, or `UNKNOWN_PLAYER`. */
function seatOf(s: State, playerId: string): number {
  const seat = s.seats.indexOf(playerId)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER")
  return seat
}

/** A living player other than nobody, named by id, or `INVALID_TARGET`. */
function livingTarget(s: State, playerId: string | null | undefined): number {
  const seat = typeof playerId === "string" ? s.seats.indexOf(playerId) : -1
  if (seat < 0 || !s.alive[seat]) throw new EngineError("INVALID_TARGET")
  return seat
}

function expect(s: State, phase: Phase): void {
  if (s.phase !== phase) throw new EngineError("INVALID_PHASE")
}

/** The player acts in the step of the night: it is theirs, or `NOT_YOUR_TURN`. */
function actor(s: State, phase: Phase, seat: number): void {
  expect(s, phase)
  if (!actorsOf(s).includes(seat)) throw new EngineError("NOT_YOUR_TURN")
}

/** The Thief keeps their card or takes one of the middle, and must take a Werewolf when both are (p. 9). */
export function steal(ctx: Ctx, seat: number, cardId: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "thief", seat)
  const bothWolves = s.middle.every((card) => roleOfCard(s, card) === "werewolf")
  if (cardId === null) {
    if (bothWolves) throw new EngineError("MUST_TAKE_WEREWOLF")
  } else {
    const index = s.middle.findIndex((card) => s.ids[card] === cardId)
    if (index < 0) throw new EngineError("UNKNOWN_CARD")
    const taken = s.middle[index]!
    s.middle[index] = s.held[seat]!
    s.held[seat] = taken
  }
  const card = cardId === null ? null : faceOf(s, s.held[seat]!)
  tell(ctx, { type: "stole", card }, [s.seats[seat]!])
  nextNightStep(ctx, at)
}

/** Cupid makes two players lovers, themselves possibly (p. 6); the lovers learn each other (p. 12). */
export function couple(ctx: Ctx, seat: number, targets: readonly number[], at?: number): void {
  const { s } = ctx
  actor(s, "cupid", seat)
  const [a, b] = targets
  if (targets.length !== 2 || a === undefined || b === undefined || a === b) throw new EngineError("INVALID_TARGET")
  s.lovers = [Math.min(a, b), Math.max(a, b)]
  const told = [...new Set([s.seats[a]!, s.seats[b]!, s.seats[seat]!])]
  tell(ctx, { type: "lovers", seats: [...s.lovers] }, s.seats.filter((id) => told.includes(id)))
  nextNightStep(ctx, at)
}

/** The Seer sees the card of another living player (p. 13). */
export function see(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  actor(s, "seer", seat)
  if (target === seat) throw new EngineError("INVALID_TARGET")
  tell(ctx, { type: "seen", seat: target, card: faceOf(s, s.held[target]!) }, [s.seats[seat]!])
  nextNightStep(ctx, at)
}

/** The Werewolves may point at a living player who is not a Werewolf, and not at their own lover (reading "Who the Werewolves may choose"). */
export function canBite(s: State, wolf: number, target: number): boolean {
  return s.alive[target] === true && !isWolf(s, target) && partnerOf(s, wolf) !== target
}

/** A Werewolf points at `target`; the step ends at once when every living Werewolf points at the same player, or when the time is not known and they all have pointed. */
export function bite(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  actor(s, "wolves", seat)
  if (!canBite(s, seat, target)) throw new EngineError("INVALID_TARGET")
  s.picks = submit(s.picks, s.seats[seat]!, target)
  if (!allSubmitted(s.picks)) return
  const targets = new Set(livingWolves(s).map((wolf) => s.picks[s.seats[wolf]!]))
  if (targets.size === 1 || s.timer === null) {
    endWolves(ctx)
    nextNightStep(ctx, at)
  }
}

/** The Little Girl spies, once a night, while the Werewolves choose (p. 8). */
export function spy(ctx: Ctx, seat: number): void {
  const { s } = ctx
  expect(s, "wolves")
  const girl = holderOf(s, "littleGirl")
  if (girl !== seat || !s.alive[seat] || s.spied) throw new EngineError("NOT_YOUR_TURN")
  s.spied = true
}

/** The Witch heals the victim, poisons a player, both or neither, each potion once in the game (p. 14, reading "The Witch's two potions in one night"). */
export function brew(ctx: Ctx, seat: number, heal: boolean, poison: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "witch", seat)
  if (heal && (!s.heal || s.victim === null)) throw new EngineError("POTION_USED")
  if (poison !== null && !s.poison) throw new EngineError("POTION_USED")
  if (heal) {
    s.heal = false
    s.healed = true
  }
  if (poison !== null) {
    s.poison = false
    s.poisoned = poison
  }
  tell(ctx, { type: "potions", healed: heal ? s.victim : null, poisoned: poison }, [s.seats[seat]!])
  nextNightStep(ctx, at)
}

/** A living player is ready to vote; the debate ends when every living player is. */
export function ready(ctx: Ctx, seat: number, at?: number): void {
  const { s } = ctx
  expect(s, "debate")
  if (!s.alive[seat]) throw new EngineError("NOT_YOUR_TURN")
  s.ready = submit(s.ready, s.seats[seat]!, true)
  if (allSubmitted(s.ready)) enter(ctx, "vote", at)
}

/**
 * A living player votes, or votes for nobody (`NOBODY`), and may vote again until the vote is counted. In the election anybody may be chosen, oneself included (p. 21); in the vote, another player, never a
 * lover's partner (p. 6, reading "Voting for oneself"). The vote is counted once everybody has voted.
 */
export function vote(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  if (s.phase !== "election" && s.phase !== "vote") throw new EngineError("INVALID_PHASE")
  if (!s.alive[seat]) throw new EngineError("NOT_YOUR_TURN")
  if (target !== NOBODY) {
    if (!s.alive[target]) throw new EngineError("INVALID_TARGET")
    if (s.phase === "vote" && target === seat) throw new EngineError("INVALID_TARGET")
    if (s.phase === "vote" && partnerOf(s, seat) === target) throw new EngineError("PARTNER_VOTE")
  }
  s.votes = submit(s.votes, s.seats[seat]!, target)
  if (!allSubmitted(s.votes)) return
  if (s.phase === "election") endElection(ctx, at)
  else endVote(ctx, at)
}

/** The dead Hunter shoots another living player, or nobody (p. 5). */
export function shoot(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  expect(s, "hunter")
  if (s.shooters[0] !== seat) throw new EngineError("NOT_YOUR_TURN")
  shootNow(ctx, target === NOBODY ? null : target, at)
}

/** The dead Sheriff names a living successor (p. 9). */
export function name(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  expect(s, "succession")
  if (s.successor !== seat) throw new EngineError("NOT_YOUR_TURN")
  nameNow(ctx, target, at)
}

/**
 * The clock ran out on the step (reading "Choices not made in time"): the Thief keeps their card or takes a Werewolf at random when both are, Cupid's lovers are drawn, the Werewolves' choice is counted, the
 * votes are counted, the debate gives way to the vote, the Hunter shoots nobody and a Sheriff is drawn; a step nobody acts in simply ends.
 */
export function timeout(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const actors = actorsOf(s)
  switch (s.phase) {
    case "thief":
      if (actors.length > 0) {
        const wolves = s.middle.every((card) => roleOfCard(s, card) === "werewolf")
        return steal(ctx, actors[0]!, wolves ? s.ids[s.middle[anyOf(ctx, [0, 1])]!]! : null, at)
      }
      return nextNightStep(ctx, at)
    case "cupid":
      if (actors.length > 0) {
        const first = anyOf(ctx, living(s))
        const second = anyOf(ctx, living(s).filter((seat) => seat !== first))
        return couple(ctx, actors[0]!, [first, second], at)
      }
      return nextNightStep(ctx, at)
    case "wolves":
      endWolves(ctx)
      return nextNightStep(ctx, at)
    case "seer":
    case "witch":
      return nextNightStep(ctx, at)
    case "election":
      return endElection(ctx, at)
    case "debate":
      return enter(ctx, "vote", at)
    case "vote":
      return endVote(ctx, at)
    case "hunter":
      return shootNow(ctx, null, at)
    case "succession":
      return nameNow(ctx, anyOf(ctx, living(s)), at)
    case "over":
      throw new EngineError("GAME_OVER")
  }
}

/** A player names somebody, or nobody (`null`): a seat, or `NOBODY`. */
function targetOrNobody(s: State, playerId: string | null): number {
  return playerId === null ? NOBODY : livingTarget(s, playerId)
}

/** Plays an action and says what it did. */
export function step(state: State, action: Action): WerewolfStep {
  if (state.phase === "over") throw new EngineError("GAME_OVER")
  const ctx = open(state)
  const { s } = ctx
  if (action.type === TIMEOUT) {
    if (!isSystemAction(action)) throw new EngineError("INVALID_ACTION")
    timeout(ctx, action.at)
    return close(ctx)
  }
  const seat = seatOf(s, action.playerId)
  const at = action.at
  switch (action.type) {
    case "steal":
      if (action.card !== null && typeof action.card !== "number") throw new EngineError("INVALID_ACTION")
      steal(ctx, seat, action.card, at)
      break
    case "couple":
      if (!Array.isArray(action.targets)) throw new EngineError("INVALID_ACTION")
      expect(s, "cupid")
      couple(ctx, seat, action.targets.map((id) => livingTarget(s, id)), at)
      break
    case "see":
      expect(s, "seer")
      see(ctx, seat, livingTarget(s, action.target), at)
      break
    case "bite":
      expect(s, "wolves")
      bite(ctx, seat, livingTarget(s, action.target), at)
      break
    case "spy":
      spy(ctx, seat)
      break
    case "potion":
      expect(s, "witch")
      if (typeof action.heal !== "boolean") throw new EngineError("INVALID_ACTION")
      brew(ctx, seat, action.heal, action.poison === null ? null : livingTarget(s, action.poison), at)
      break
    case "ready":
      ready(ctx, seat, at)
      break
    case "vote":
      vote(ctx, seat, targetOrNobody(s, action.target), at)
      break
    case "shoot":
      expect(s, "hunter")
      shoot(ctx, seat, targetOrNobody(s, action.target), at)
      break
    case "name":
      expect(s, "succession")
      name(ctx, seat, livingTarget(s, action.target), at)
      break
    default:
      throw new EngineError("INVALID_ACTION")
  }
  return close(ctx)
}
