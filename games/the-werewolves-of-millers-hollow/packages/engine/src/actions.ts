import { EngineError, allSubmitted, cleanText, isSystemAction, shuffle, submit } from "@pbgo/engine-kit"
import { ROLE_KEYS, isWolfRole } from "./roles"
import {
  type Ctx,
  actorsOf,
  anyOf,
  canAccuse,
  canBite,
  chooseNow,
  clearNow,
  clock,
  close,
  endElection,
  endVote,
  endWolves,
  execute,
  faceOf,
  farmers,
  homeOf,
  hasPower,
  harvest,
  isVagabond,
  isWolf,
  kill,
  lodgeNow,
  living,
  livingWolves,
  nameCaptainNow,
  nameNow,
  neighbours,
  nextNightStep,
  occupant,
  open,
  pardonNow,
  lovesOf,
  powerSeat,
  readWall,
  sheriffFirst,
  roleOf,
  roleOfCard,
  settle,
  shootNow,
  tell,
  toVote,
  wolfCard,
  WALL_MAX,
} from "./machine"
import { type Action, DRUNK_RESULTS, NOBODY, type Phase, type State, TIMEOUT, type WerewolfStep } from "./types"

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

/** A living player, named by id, or `INVALID_TARGET`. */
function livingTarget(s: State, playerId: string | null | undefined): number {
  const seat = typeof playerId === "string" ? s.seats.indexOf(playerId) : -1
  if (seat < 0 || !s.alive[seat]) throw new EngineError("INVALID_TARGET")
  return seat
}

/** Living players, named by ids, each once, or `INVALID_TARGET`. */
function livingTargets(s: State, playerIds: unknown): number[] {
  if (!Array.isArray(playerIds)) throw new EngineError("INVALID_ACTION")
  const seats = playerIds.map((id: unknown) => livingTarget(s, typeof id === "string" ? id : null))
  if (new Set(seats).size !== seats.length) throw new EngineError("INVALID_TARGET")
  return seats
}

function expect(s: State, phase: Phase): void {
  if (s.phase !== phase) throw new EngineError("INVALID_PHASE")
}

/** The player acts in the step of the night: it is theirs, or `NOT_YOUR_TURN`. */
function actor(s: State, phase: Phase, seat: number): void {
  expect(s, phase)
  if (!actorsOf(s).includes(seat)) throw new EngineError("NOT_YOUR_TURN")
}

/** The player holds a building's power by day: they live in it, alive, and its single power is not used (`once`), or `NOT_YOUR_TURN` / `POWER_USED`. */
function dweller(s: State, seat: number, building: "church" | "hovel" | "school" | "barber", once: boolean): void {
  if (s.phase !== "debate" && s.phase !== "vote" && s.phase !== "chain") throw new EngineError("INVALID_PHASE")
  if (occupant(s, building) !== seat) throw new EngineError("NOT_YOUR_TURN")
  if (once && s.used[seat]) throw new EngineError("POWER_USED")
}

// --- The night of the base game

/** The Thief keeps their card or takes one of the middle, and must take a Werewolf when both are (p. 9). */
export function steal(ctx: Ctx, seat: number, cardId: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "thief", seat)
  const bothWolves = s.middle.every((card) => isWolfRole(roleOfCard(s, card)))
  if (cardId === null) {
    if (bothWolves) throw new EngineError("MUST_TAKE_WEREWOLF")
    // The Harvest Festival's Thief must change their card, with the middle or with a player (New Moon p. 14)
    if (harvest(s)) throw new EngineError("INVALID_ACTION")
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

/**
 * The Harvest Festival's Thief, who did not take a card of the middle, changes their card with another living player's (New Moon p. 14), but must take a Werewolf of the middle when both are; each learns their
 * new card.
 */
export function swap(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  actor(s, "thief", seat)
  if (!harvest(s) || target === seat) throw new EngineError("INVALID_TARGET")
  if (s.middle.every((card) => isWolfRole(roleOfCard(s, card)))) throw new EngineError("MUST_TAKE_WEREWOLF")
  const mine = s.held[seat]!
  s.held[seat] = s.held[target]!
  s.held[target] = mine
  tell(ctx, { type: "swapped", seat: target, card: faceOf(s, s.held[seat]!) }, [s.seats[seat]!])
  tell(ctx, { type: "swapped", seat: target, card: faceOf(s, mine) }, [s.seats[target]!])
  nextNightStep(ctx, at)
}

/**
 * Cupid makes two players lovers, themselves possibly (p. 6); the lovers learn each other (p. 12). With the Harvest Festival, Cupid then points at one of the lovers and another player: the Deceitful Lover and the
 * Secret Lover, who learn each other (New Moon p. 16).
 */
export function couple(ctx: Ctx, seat: number, targets: readonly number[], at?: number): void {
  const { s } = ctx
  actor(s, "cupid", seat)
  const [a, b] = targets
  if (targets.length !== 2 || a === undefined || b === undefined || a === b) throw new EngineError("INVALID_TARGET")
  if (s.lovers.length === 2) {
    const deceitful = s.lovers.includes(a) ? a : b
    const secret = deceitful === a ? b : a
    if (!s.lovers.includes(deceitful) || s.lovers.includes(secret)) throw new EngineError("INVALID_TARGET")
    s.deceitful = deceitful
    s.secret = secret
    tell(ctx, { type: "secretLovers", seats: [deceitful, secret] }, s.seats.filter((_, other) => other === seat || other === deceitful || other === secret))
    return nextNightStep(ctx, at)
  }
  s.lovers = [Math.min(a, b), Math.max(a, b)]
  const told = [...new Set([s.seats[a]!, s.seats[b]!, s.seats[seat]!])]
  tell(ctx, { type: "lovers", seats: [...s.lovers] }, s.seats.filter((id) => told.includes(id)))
  // The Harvest Festival's Cupid chooses again, when a third player is left to choose, with time anew
  if (actorsOf(s).includes(seat)) return clock(s, at)
  nextNightStep(ctx, at)
}

/** With Double You, the second card of `seat`, which the Seer and the Confessor see with the first (New Moon p. 11). */
const secondOf = (s: State, seat: number) => (s.duo.length > 0 ? { second: faceOf(s, s.duo[seat]!) } : {})

/** The Seer sees the card of another living player (p. 13). */
export function see(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  actor(s, "seer", seat)
  if (target === seat) throw new EngineError("INVALID_TARGET")
  if (harvest(s)) {
    // The Harvest Festival: the chosen player's card and their two living neighbours', with no name (New Moon p. 13)
    const seen = [target, ...neighbours(s, target)].map((other) => faceOf(s, s.held[other]!))
    tell(ctx, { type: "visions", cards: shuffle(seen, ctx.rng) }, [s.seats[seat]!])
    return nextNightStep(ctx, at)
  }
  tell(ctx, { type: "seen", seat: target, card: faceOf(s, s.held[target]!), ...secondOf(s, target) }, [s.seats[seat]!])
  nextNightStep(ctx, at)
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
  // The Harvest Festival's Little Girl wakes too late: she spies on the Witch, and is never caught (New Moon p. 14)
  expect(s, harvest(s) ? "witch" : "wolves")
  if (!hasPower(s, seat, "littleGirl") || s.spied) throw new EngineError("NOT_YOUR_TURN")
  s.spied = true
  if (harvest(s)) tell(ctx, { type: "witchSpied", seat: actorsOf(s)[0] ?? null }, [s.seats[seat]!])
}

/** The Witch heals the victim, poisons a player, both or neither, each potion once in the game (p. 14, reading "The Witch's two potions in one night"). */
export function brew(ctx: Ctx, seat: number, heal: boolean, poison: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "witch", seat)
  if (harvest(s)) return pour(ctx, seat, heal, poison, at)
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

/**
 * The Harvest Festival's drunken Witch has one potion, and does not know which (New Moon p. 15): she chooses a player, or nobody, and the box falls (reading "The Harvest Festival's potion and the box"): healed,
 * healed and a Simple Villager, healed and a Werewolf, or eliminated, told aloud; the Witch and the player learn whom it fell on.
 */
function pour(ctx: Ctx, seat: number, heal: boolean, target: number | null, at?: number): void {
  const { s } = ctx
  if (heal) throw new EngineError("INVALID_ACTION")
  if (target !== null) {
    if (!s.heal) throw new EngineError("POTION_USED")
    s.heal = false
    const result = DRUNK_RESULTS[Math.floor(ctx.rng() * DRUNK_RESULTS.length)]!
    if (result === "eliminated") s.poisoned = target
    else if (s.victim === target) s.healed = true
    if (result === "villager") {
      s.cards[s.held[target]!] = ROLE_KEYS.indexOf("villager")
      s.turned[target] = false
    }
    if (result === "werewolf" && !isWolf(s, target)) {
      s.turned[target] = true
      tell(ctx, { type: "turned", seat: target }, s.seats.filter((_, other) => other === target || (s.alive[other] && isWolf(s, other))))
    }
    ctx.events.push({ event: { type: "drunk", result, seat: null } })
    tell(ctx, { type: "drunk", result, seat: target }, s.seats.filter((_, other) => other === seat || other === target))
  }
  nextNightStep(ctx, at)
}

// --- The night of the expansions

/** The Wild Child chooses another player as their model (Characters p. 16). */
export function model(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  actor(s, "wildChild", seat)
  if (target === seat) throw new EngineError("INVALID_TARGET")
  s.model = target
  tell(ctx, { type: "model", seat: target }, [s.seats[seat]!])
  nextNightStep(ctx, at)
}

/** The Wolf-Hound chooses their side, for good (Characters p. 18); a Werewolf now, the Werewolves learn it. */
export function side(ctx: Ctx, seat: number, wolf: boolean, at?: number): void {
  const { s } = ctx
  actor(s, "wolfHound", seat)
  s.houndChose = true
  tell(ctx, { type: "hound", wolf }, [s.seats[seat]!])
  if (wolf) {
    s.turned[seat] = true
    tell(ctx, { type: "turned", seat }, s.seats.filter((_, other) => other === seat || (s.alive[other] && isWolf(s, other))))
  }
  nextNightStep(ctx, at)
}

/** The Actor takes one of the cards aside, whose power they hold until the next night, or none (Characters p. 10). */
export function play(ctx: Ctx, seat: number, cardId: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "actor", seat)
  if (cardId !== null) {
    const index = s.aside.findIndex((card) => s.ids[card] === cardId)
    if (index < 0) throw new EngineError("UNKNOWN_CARD")
    s.acting = s.aside[index]!
    s.aside.splice(index, 1)
  }
  tell(ctx, { type: "acted", card: s.acting === null ? null : faceOf(s, s.acting) }, [s.seats[seat]!])
  nextNightStep(ctx, at)
}

/** The Fox points at a player: is a Werewolf among them and their two living neighbours? A no takes the power (Characters p. 13; reading "The Fox's group"). */
export function sniff(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "fox", seat)
  if (target !== null) {
    const wolf = [target, ...neighbours(s, target)].some((other) => isWolf(s, other))
    if (!wolf) s.foxLost = true
    tell(ctx, { type: "sniffed", seat: target, wolf }, [s.seats[seat]!])
  }
  nextNightStep(ctx, at)
}

/** The Defender protects a player, themselves possibly, never the one of the night before (New Moon p. 27). */
export function shield(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "defender", seat)
  if (target !== null && target === s.lastShielded) throw new EngineError("SAME_PROTECTION")
  // The Harvest Festival: themselves or a neighbour (New Moon p. 17)
  if (target !== null && harvest(s) && target !== seat && !neighbours(s, seat).includes(target)) throw new EngineError("INVALID_TARGET")
  s.shielded = target
  nextNightStep(ctx, at)
}

/** The Big Bad Wolf devours a second victim, not a Werewolf (Characters p. 19). */
export function devour(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "bigBadWolf", seat)
  if (target !== null && (!canBite(s, seat, target) || target === s.victim)) throw new EngineError("INVALID_TARGET")
  s.second = target
  nextNightStep(ctx, at)
}

/** The Cursed Wolf-Father infects the Werewolves' victim instead of devouring them, once in the game: they are a Werewolf now and keep their power (Characters p. 20). */
export function infect(ctx: Ctx, seat: number, yes: boolean, at?: number): void {
  const { s } = ctx
  actor(s, "infect", seat)
  if (yes) {
    const victim = s.victim!
    s.cursedUsed = true
    s.infecting = victim
    s.infected[victim] = true
    s.turned[victim] = true
    s.victim = null
    tell(ctx, { type: "infected", seat: victim }, s.seats.filter((_, other) => s.alive[other] && isWolf(s, other)))
  }
  nextNightStep(ctx, at)
}

/** The White Werewolf kills another Werewolf, every other night (Characters p. 19). */
export function betray(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "whiteWolf", seat)
  if (target !== null && (target === seat || !isWolf(s, target))) throw new EngineError("INVALID_TARGET")
  s.betrayed = target
  nextNightStep(ctx, at)
}

/** The Raven puts up a poster against a player, never a Vagabond: two votes against them tomorrow (The Village p. 17). */
export function post(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "raven", seat)
  if (target !== null && isVagabond(s, target)) throw new EngineError("INVALID_TARGET")
  s.raven = target
  nextNightStep(ctx, at)
}

/** The Pyromaniac sets fire to a player's building, once in the game (The Village p. 16). */
export function burn(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  actor(s, "pyromaniac", seat)
  if (target !== null) {
    if (homeOf(s, target) === null) throw new EngineError("INVALID_TARGET")
    s.pyroUsed = true
    s.burning = target
  }
  nextNightStep(ctx, at)
}

/** The Piper charms two players, or one when only one is left; then the charmed learn who is charmed (New Moon p. 28). */
export function charm(ctx: Ctx, seat: number, targets: readonly number[], at?: number): void {
  const { s } = ctx
  actor(s, "piper", seat)
  const free = living(s).filter((other) => other !== seat && !s.charmed[other])
  // The Harvest Festival's Piper charms one player a night (New Moon p. 17)
  if (targets.length !== Math.min(harvest(s) ? 1 : 2, free.length) || targets.some((target) => !free.includes(target))) throw new EngineError("INVALID_TARGET")
  for (const target of targets) s.charmed[target] = true
  const charmed = s.seats.flatMap((_, other) => (s.charmed[other] ? [other] : []))
  tell(ctx, { type: "charmed", seats: charmed }, s.seats.filter((_, other) => other === seat || (s.charmed[other] && s.alive[other])))
  nextNightStep(ctx, at)
}

// --- The day

/** A living player is ready to vote; the debate ends when every living player is. */
export function ready(ctx: Ctx, seat: number, at?: number): void {
  const { s } = ctx
  expect(s, "debate")
  if (!s.alive[seat]) throw new EngineError("NOT_YOUR_TURN")
  s.ready = submit(s.ready, s.seats[seat]!, true)
  if (allSubmitted(s.ready)) toVote(ctx, at)
}

/**
 * A voter votes, or votes for nobody (`NOBODY`), and may vote again until the vote is counted. In the election anybody living may be chosen, oneself included (p. 21); in the Farmers' election, a Farmer; in the
 * vote, a player one may accuse. The vote is counted once everybody has voted.
 */
export function vote(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  if (s.phase === "chain") return clear(ctx, seat, target, at)
  if (s.phase !== "election" && s.phase !== "captain" && s.phase !== "vote") throw new EngineError("INVALID_PHASE")
  if (!(s.seats[seat]! in s.votes)) throw new EngineError("CANNOT_VOTE")
  if (target !== NOBODY) {
    if (!s.alive[target]) throw new EngineError("INVALID_TARGET")
    if (s.phase === "captain" && !farmers(s).includes(target)) throw new EngineError("INVALID_TARGET")
    if (s.phase === "vote" && lovesOf(s, seat, target)) throw new EngineError("PARTNER_VOTE")
    if (s.phase === "vote" && !canAccuse(s, seat, target)) throw new EngineError("INVALID_TARGET")
  }
  const sheriff = sheriffFirst(s)
  if (sheriff !== null && sheriff !== seat) throw new EngineError("NOT_YOUR_TURN")
  s.votes = submit(s.votes, s.seats[seat]!, target)
  if (!allSubmitted(s.votes)) {
    // The others' time starts once the Sheriff has voted
    if (sheriff !== null) clock(s, at)
    return
  }
  if (s.phase === "vote") endVote(ctx, at)
  else endElection(ctx, at)
}

/** In the chain of "It surely isn't him!", the chooser declares innocent a player who is still standing, never themselves (New Moon p. 9). */
export function clear(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  expect(s, "chain")
  if (s.chooser !== seat) throw new EngineError("NOT_YOUR_TURN")
  if (target === seat || !s.standing.includes(target)) throw new EngineError("INVALID_TARGET")
  clearNow(ctx, target, at)
}

/** A living player writes their line on the wall, or none (`null`), and may write it again until the wall is read (New Moon p. 10). */
export function write(ctx: Ctx, seat: number, text: string | null, at?: number): void {
  const { s } = ctx
  expect(s, "wall")
  if (!(s.seats[seat]! in s.lines)) throw new EngineError("NOT_YOUR_TURN")
  const line = text === null || (typeof text === "string" && text.trim() === "") ? "" : cleanText(text, { max: WALL_MAX })
  s.lines = submit(s.lines, s.seats[seat]!, line)
  if (allSubmitted(s.lines)) readWall(ctx, at)
}

/** The Wandering Judge calls a second vote, once in the game; nobody learns it before the first vote is over (Characters p. 8, reading "The Wandering Judge's signal"). */
export function judge(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (s.phase !== "vote" && s.phase !== "chain") throw new EngineError("INVALID_PHASE")
  if (!hasPower(s, seat, "judge")) throw new EngineError("NOT_YOUR_TURN")
  if (s.judgeUsed || s.judgeCalled) throw new EngineError("POWER_USED")
  s.judgeCalled = true
}

/** The condemned player asks the Lord for a pardon (reading "The Lord's pardon"). */
export function plead(ctx: Ctx, seat: number): void {
  const { s } = ctx
  expect(s, "pardon")
  if (s.condemned !== seat) throw new EngineError("NOT_YOUR_TURN")
  s.pleaded = true
}

/** The Lord pardons the condemned player who asked, or lets the vote stand (The Village p. 14). */
export function pardon(ctx: Ctx, seat: number, yes: boolean, at?: number): void {
  const { s } = ctx
  expect(s, "pardon")
  if (occupant(s, "manor") !== seat) throw new EngineError("NOT_YOUR_TURN")
  if (yes && !s.pleaded) throw new EngineError("NOT_ASKED")
  pardonNow(ctx, yes, at)
}

/**
 * The Devoted Servant takes the condemned player's card, unseen, and gives theirs to die with (Characters p. 11): the new character's powers are whole again (pp. 27–30), what touched the condemned player stays
 * with them. A lover may not; a Sheriff Servant is Sheriff no more and names a successor.
 */
export function serve(ctx: Ctx, seat: number, at?: number): void {
  const { s } = ctx
  expect(s, "servant")
  const condemned = s.condemned!
  if (!hasPower(s, seat, "servant") || seat === condemned || s.lovers.includes(seat)) throw new EngineError("NOT_YOUR_TURN")
  const card = s.held[condemned]!
  s.held[condemned] = s.held[seat]!
  s.held[seat] = card
  noteServed(ctx, seat)
  const role = roleOf(s, seat)
  if (role === "witch") {
    s.heal = true
    s.poison = true
  }
  if (role === "fox") s.foxLost = false
  if (role === "elder") s.elderHit = false
  if (role === "judge") s.judgeUsed = false
  if (role === "wildChild") s.model = null
  if (role === "wolfHound") s.houndChose = false
  if (s.sheriff === seat) {
    s.sheriff = null
    s.successor = seat
  }
  execute(ctx, at)
}

function noteServed(ctx: Ctx, seat: number): void {
  const { s } = ctx
  // Everybody sees the Servant reveal themselves; only they learn the card they take
  ctx.events.push({ event: { type: "served", seat, card: faceOf(s, s.held[s.condemned!]!) } })
  tell(ctx, { type: "seen", seat, card: faceOf(s, s.held[seat]!) }, [s.seats[seat]!])
}

/** The Schoolteacher forbids up to two players to vote today, never a Vagabond (The Village p. 9). */
export function forbid(ctx: Ctx, seat: number, targets: readonly number[]): void {
  const { s } = ctx
  dweller(s, seat, "school", false)
  if (s.phase !== "debate") throw new EngineError("INVALID_PHASE")
  if (targets.length > 2 || targets.some((target) => target === seat || isVagabond(s, target))) throw new EngineError("INVALID_TARGET")
  s.forbidden = [...targets]
  ctx.events.push({ event: { type: "forbidden", seats: [...targets] } })
}

/** The Confessor sees the card of a player, once in the game (The Village p. 7). */
export function confess(ctx: Ctx, seat: number, target: number): void {
  const { s } = ctx
  dweller(s, seat, "church", true)
  if (target === seat) throw new EngineError("INVALID_TARGET")
  s.used[seat] = true
  tell(ctx, { type: "confessed", seat: target, card: faceOf(s, s.held[target]!), ...secondOf(s, target) }, [s.seats[seat]!])
}

/** The Bonesetter gives a player back the single power of their building, once in the game (The Village p. 8). */
export function mend(ctx: Ctx, seat: number, target: number): void {
  const { s } = ctx
  dweller(s, seat, "hovel", true)
  if (target === seat || !s.used[target] || homeOf(s, target) === null) throw new EngineError("INVALID_TARGET")
  s.used[seat] = true
  s.used[target] = false
  ctx.events.push({ event: { type: "mended", seat: target } })
}

/** The Barber kills a player, never a Vagabond, once in the game; when it was not a Werewolf, the Barber dies too (The Village p. 11). */
export function shave(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  dweller(s, seat, "barber", true)
  if (s.phase !== "debate") throw new EngineError("INVALID_PHASE")
  if (target === seat || isVagabond(s, target)) throw new EngineError("INVALID_TARGET")
  s.used[seat] = true
  const wolf = wolfCard(s, target)
  kill(ctx, target, "razor")
  if (!wolf) kill(ctx, seat, "razor")
  s.after = "debate"
  settle(ctx, at)
}

/** The Bailiff gives the first empty building to a living Vagabond, or leaves it empty (The Village p. 13). */
export function lodge(ctx: Ctx, seat: number, target: number | null, at?: number): void {
  const { s } = ctx
  expect(s, "bailiff")
  if (occupant(s, "bailiff") !== seat) throw new EngineError("NOT_YOUR_TURN")
  if (target !== null && !isVagabond(s, target)) throw new EngineError("INVALID_TARGET")
  lodgeNow(ctx, target, at)
}

/** The dead Hunter shoots another living player, or nobody (p. 5). */
export function shoot(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  expect(s, "hunter")
  if (s.shooters[0] !== seat) throw new EngineError("NOT_YOUR_TURN")
  // The Harvest Festival: one of their two living neighbours (New Moon p. 14)
  if (target !== NOBODY && harvest(s) && !neighbours(s, seat).includes(target)) throw new EngineError("INVALID_TARGET")
  shootNow(ctx, target === NOBODY ? null : target, at)
}

/** The dead Sheriff names a living successor (p. 9); the dead Captain, a living Farmer (The Village p. 6). */
export function name(ctx: Ctx, seat: number, target: number, at?: number): void {
  const { s } = ctx
  if (s.phase === "captainSuccession") {
    if (s.captainSuccessor !== seat) throw new EngineError("NOT_YOUR_TURN")
    if (!farmers(s).includes(target)) throw new EngineError("INVALID_TARGET")
    return nameCaptainNow(ctx, target, at)
  }
  expect(s, "succession")
  if (s.successor !== seat) throw new EngineError("NOT_YOUR_TURN")
  nameNow(ctx, target, at)
}

/** The dead Scapegoat chooses who may vote tomorrow (New Moon p. 26). */
export function choose(ctx: Ctx, seat: number, targets: readonly number[], at?: number): void {
  const { s } = ctx
  expect(s, "scapegoat")
  if (s.scapegoat !== seat) throw new EngineError("NOT_YOUR_TURN")
  chooseNow(ctx, [...targets].sort((a, b) => a - b), at)
}

/**
 * The clock ran out on the step (reading "Choices not made in time"): a choice not made gives the power up, but where the rules want one: the Thief takes a Werewolf when both are, Cupid's lovers and the Wild
 * Child's model are drawn, the Werewolves' choice is counted, the Wolf-Hound stays a Villager, the votes are counted, the debate gives way to the vote, a Sheriff or a Captain is drawn.
 */
export function timeout(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  const actors = actorsOf(s)
  switch (s.phase) {
    case "thief":
      if (actors.length > 0) {
        const wolves = s.middle.every((card) => isWolfRole(roleOfCard(s, card)))
        // The Harvest Festival's Thief must change: a card of the middle, drawn
        return steal(ctx, actors[0]!, wolves || harvest(s) ? s.ids[s.middle[anyOf(ctx, [0, 1])]!]! : null, at)
      }
      return nextNightStep(ctx, at)
    case "cupid":
      if (actors.length > 0) {
        if (s.lovers.length === 2) return couple(ctx, actors[0]!, [anyOf(ctx, s.lovers), anyOf(ctx, living(s).filter((seat) => !s.lovers.includes(seat)))], at)
        const first = anyOf(ctx, living(s))
        const second = anyOf(ctx, living(s).filter((seat) => seat !== first))
        couple(ctx, actors[0]!, [first, second], at)
        // The Harvest Festival's second choice, drawn too
        if (s.phase === "cupid" && s.secret === null) timeout(ctx, at)
        return
      }
      return nextNightStep(ctx, at)
    case "wildChild":
      if (actors.length > 0) return model(ctx, actors[0]!, anyOf(ctx, living(s).filter((seat) => seat !== actors[0])), at)
      return nextNightStep(ctx, at)
    case "wolfHound":
      if (actors.length > 0) return side(ctx, actors[0]!, false, at)
      return nextNightStep(ctx, at)
    case "wolves":
      endWolves(ctx)
      return nextNightStep(ctx, at)
    case "election":
    case "captain":
      return endElection(ctx, at)
    case "debate":
      return toVote(ctx, at)
    case "vote": {
      // The Harvest Festival's Sheriff who lets the clock run out votes for nobody, and the others' time starts
      const sheriff = sheriffFirst(s)
      if (sheriff !== null) return vote(ctx, sheriff, NOBODY, at)
      return endVote(ctx, at)
    }
    case "chain":
      return clearNow(ctx, anyOf(ctx, s.standing.filter((seat) => seat !== s.chooser)), at)
    case "wall":
      return readWall(ctx, at)
    case "pardon":
      return pardonNow(ctx, false, at)
    case "servant":
      return execute(ctx, at)
    case "hunter":
      return shootNow(ctx, null, at)
    case "succession":
      return nameNow(ctx, anyOf(ctx, living(s)), at)
    case "captainSuccession":
      return nameCaptainNow(ctx, anyOf(ctx, farmers(s)), at)
    case "scapegoat":
      return chooseNow(ctx, null, at)
    case "bailiff":
      return lodgeNow(ctx, null, at)
    case "over":
      throw new EngineError("GAME_OVER")
    default:
      return nextNightStep(ctx, at)
  }
}

/** A player names somebody, or nobody (`null`): a seat, or `NOBODY`. */
function targetOrNobody(s: State, playerId: string | null): number {
  return playerId === null ? NOBODY : livingTarget(s, playerId)
}

/** A player names somebody, or nobody: a seat, or `null`. */
function targetOrNull(s: State, playerId: string | null): number | null {
  return playerId === null ? null : livingTarget(s, playerId)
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
    case "swap":
      expect(s, "thief")
      swap(ctx, seat, livingTarget(s, action.target), at)
      break
    case "steal":
      if (action.card !== null && typeof action.card !== "number") throw new EngineError("INVALID_ACTION")
      steal(ctx, seat, action.card, at)
      break
    case "couple":
      expect(s, "cupid")
      couple(ctx, seat, livingTargets(s, action.targets), at)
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
      brew(ctx, seat, action.heal, targetOrNull(s, action.poison), at)
      break
    case "model":
      expect(s, "wildChild")
      model(ctx, seat, livingTarget(s, action.target), at)
      break
    case "side":
      if (typeof action.wolf !== "boolean") throw new EngineError("INVALID_ACTION")
      side(ctx, seat, action.wolf, at)
      break
    case "play":
      if (action.card !== null && typeof action.card !== "number") throw new EngineError("INVALID_ACTION")
      play(ctx, seat, action.card, at)
      break
    case "sniff":
      expect(s, "fox")
      sniff(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "shield":
      expect(s, "defender")
      shield(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "devour":
      expect(s, "bigBadWolf")
      devour(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "infect":
      if (typeof action.infect !== "boolean") throw new EngineError("INVALID_ACTION")
      infect(ctx, seat, action.infect, at)
      break
    case "betray":
      expect(s, "whiteWolf")
      betray(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "post":
      expect(s, "raven")
      post(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "burn":
      expect(s, "pyromaniac")
      burn(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "charm":
      expect(s, "piper")
      charm(ctx, seat, livingTargets(s, action.targets), at)
      break
    case "ready":
      ready(ctx, seat, at)
      break
    case "vote":
      vote(ctx, seat, targetOrNobody(s, action.target), at)
      break
    case "judge":
      judge(ctx, seat)
      break
    case "plead":
      plead(ctx, seat)
      break
    case "pardon":
      if (typeof action.pardon !== "boolean") throw new EngineError("INVALID_ACTION")
      pardon(ctx, seat, action.pardon, at)
      break
    case "serve":
      serve(ctx, seat, at)
      break
    case "forbid":
      forbid(ctx, seat, livingTargets(s, action.targets))
      break
    case "confess":
      confess(ctx, seat, livingTarget(s, action.target))
      break
    case "mend":
      mend(ctx, seat, livingTarget(s, action.target))
      break
    case "shave":
      shave(ctx, seat, livingTarget(s, action.target), at)
      break
    case "lodge":
      expect(s, "bailiff")
      lodge(ctx, seat, targetOrNull(s, action.target), at)
      break
    case "shoot":
      expect(s, "hunter")
      shoot(ctx, seat, targetOrNobody(s, action.target), at)
      break
    case "name":
      if (s.phase !== "succession" && s.phase !== "captainSuccession") throw new EngineError("INVALID_PHASE")
      name(ctx, seat, livingTarget(s, action.target), at)
      break
    case "choose":
      expect(s, "scapegoat")
      choose(ctx, seat, livingTargets(s, action.targets), at)
      break
    case "write":
      if (action.text !== null && typeof action.text !== "string") throw new EngineError("INVALID_ACTION")
      write(ctx, seat, action.text, at)
      break
    default:
      throw new EngineError("INVALID_ACTION")
  }
  return close(ctx)
}

export { powerSeat }
