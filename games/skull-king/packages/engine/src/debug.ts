import { playOn, playUntil } from "@pbgo/engine-kit"
import { playCard } from "./actions"
import { autoPlayFor } from "./flow"
import type { CardType, SpecialRole } from "./catalogue"
import { type Ctx, close, firstLeaderOf, hasGhost, isOver, nextToPlayOf, open, playableOf, roundsOf, stageOf, typeOf, waitingFor } from "./machine"
import { dealRound } from "./round"
import { cardsFor, roleOf } from "./scoring"
import type { Row, State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/skull-king/preview/play?scenario=<name>`). `turn`, `bids`, `trick`, `round`, `over` and `lastRound`
 * play for the players the game waits for, as an absent player would be; `mustFollow` and `ghostLeads` play on until their situation comes up; `extraRound` writes a score sheet that ties; the rigs
 * (`tigressInHand`, `kingTakesPirate`, `mermaidTakesKing`) give a player a card, and the last two have the leader of a trick lead with one. A command plays by the rules or moves cards without making one up,
 * and leaves a state the rules could have reached; a game that is over is left as it is.
 *
 * A card a rig gives comes from the cards not dealt or from Graybeard's ghost's pile, which take the card it replaces, or from another hand in exchange for another special card only: a special card added to
 * a hand never makes an earlier play of that hand illegal, a suited card could. A rig that cannot give the card (it was played this round) changes nothing.
 */

/** Guards against a loop that does not end: a round is a few hundred steps at most, a game a few thousand. */
const ROUND_STEPS = 2_000
const GAME_STEPS = 20_000

/** What the kit's `playUntil` and `playOn` read: who the game waits for and how to play for them (`GAME` is not built yet, it is made of these commands). */
const HOOKS = { isOver, waitingFor, autoPlayFor }

/** The game goes one step further: the first player it waits for is played for (a bid, a card and what follows it, the deal). */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Every bid still open is made, as an absent player bids: the first trick waits for its leader. */
const finishBids = (state: State): State => playUntil(HOOKS, state, (s) => stageOf(s) !== "bid", ROUND_STEPS)

/** Plays on until `stop` says so, the round is scored or the game is over. */
const playRound = (state: State, stop: (s: State) => boolean): State => playUntil(HOOKS, state, (s) => stop(s) || stageOf(s) === "between" || stageOf(s) === "over", ROUND_STEPS)

/** Plays on, round after round, until `stop` says so or the game is over. */
const playGame = (state: State, stop: (s: State) => boolean): State => playUntil(HOOKS, state, stop, GAME_STEPS)

/**
 * Gives the player in `seat` a card that `wanted` accepts, when their hand holds none: from the cards not dealt, else from Graybeard's ghost's pile, each taking the card of the hand it replaces (the first
 * one that `wanted` does not accept), else from another hand in exchange for a special card of theirs. Gives whether the hand holds such a card now.
 */
function give(ctx: Ctx, seat: number, wanted: (card: CardType) => boolean): boolean {
  const { s } = ctx
  const hand = s.hands[seat]!
  if (hand.some((card) => wanted(typeOf(s, card)))) return true
  const spare = hand.findIndex((card) => !wanted(typeOf(s, card)))
  if (spare < 0) return false
  for (const pile of [s.deck, s.ghost]) {
    const at = pile.findIndex((card) => wanted(typeOf(s, card)))
    if (at < 0) continue
    const [mine, theirs] = [hand[spare]!, pile[at]!]
    hand[spare] = theirs
    pile[at] = mine
    return true
  }
  const special = hand.findIndex((card) => typeOf(s, card).kind === "special" && !wanted(typeOf(s, card)))
  if (special < 0) return false
  for (const [other, theirs] of s.hands.entries()) {
    if (other === seat) continue
    const at = theirs.findIndex((card) => wanted(typeOf(s, card)))
    if (at < 0) continue
    const [mine, given] = [hand[special]!, theirs[at]!]
    hand[special] = given
    theirs[at] = mine
    return true
  }
  return false
}

/** Runs `change` for the player of the turn, once the bids are made; the state is left as it was when the change does not reach its situation. */
function rig(state: State, change: (ctx: Ctx, seat: number) => boolean): State {
  if (isOver(state)) return state
  const ready = finishBids(state)
  if (stageOf(ready) !== "play") return state
  const ctx = open(ready)
  const seat = nextToPlayOf(ctx.s)
  if (seat === null || seat === undefined) return state
  return change(ctx, seat) ? close(ctx).state : state
}

/** A card of the special role `role`. */
const isRole = (role: SpecialRole) => (card: CardType) => card.kind === "special" && card.role === role

/** Whether the trick going on holds a card played as `role` (the Tigress as she was declared). */
const roleInTrick = (s: State, role: string) => s.trick.some((play) => roleOf(typeOf(s, play.card), play.as) === role)

/**
 * At the start of a trick, its leader is given a card of the role `lead` and leads it, and the player after them is given a card of the role `wanted`; the trick holds no Mermaid but the one given (Graybeard's
 * ghost's card may come between them at two players). A trick where that cannot be done is played out, and the next one tried; nothing changes when no trick of the game allows it.
 */
function leadThenGive(state: State, lead: SpecialRole, wanted: SpecialRole): State {
  if (isOver(state)) return state
  let s = finishBids(state)
  for (let moves = 0; moves < ROUND_STEPS && !isOver(s); moves++) {
    if (stageOf(s) === "play" && s.trick.length === 0) {
      const rigged = tryLead(s, lead, wanted)
      if (rigged !== null) return rigged
    }
    s = playOne(s)
  }
  return state
}

/** `leadThenGive` on one trick that has not begun: the rigged state, or `null` when the cards cannot be given or the trick holds a Mermaid before the card is wanted. */
function tryLead(state: State, lead: SpecialRole, wanted: SpecialRole): State | null {
  const ctx = open(state)
  const { s } = ctx
  const leader = nextToPlayOf(s)
  if (leader === null || leader === undefined || !give(ctx, leader, isRole(lead))) return null
  const card = s.hands[leader]!.find((id) => isRole(lead)(typeOf(s, id)))!
  playCard(ctx, leader, card)
  const next = nextToPlayOf(s)
  if (next === null || next === undefined || roleInTrick(s, "mermaid") || !give(ctx, next, isRole(wanted))) return null
  return close(ctx).state
}

/**
 * The score sheet of the whole game that leaves the first two seats tied for the highest total: they bid 0 and took no trick in every round. The others bid 1 and took none but the last seat, which took every
 * trick; at two players Graybeard's ghost took them.
 */
function tiedSheet(s: State): Row[] {
  const n = s.seats.length
  const hands = n + (hasGhost(s) ? 1 : 0)
  return Array.from({ length: roundsOf(s) }, (_, i): Row => {
    const cards = cardsFor(i + 1, hands)
    return {
      bids: s.seats.map((_, seat) => (seat < 2 ? 0 : 1)),
      tricks: s.seats.map((_, seat) => (n > 2 && seat === n - 1 ? cards : 0)),
      bonus: s.seats.map(() => 0),
    }
  })
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** One move of the first player waited for: a bid, a card and what follows it, or the deal. */
  turn: playOne,
  /** Every bid made: the first trick waits for its leader. */
  bids: finishBids,
  /** The trick going on played to its end, the bids made first when they are still open. */
  trick: (state) => {
    const ready = finishBids(state)
    if (stageOf(ready) !== "play") return ready
    const taken = ready.taken.length
    return playRound(ready, (s) => s.taken.length > taken)
  },
  /** The round played to its score; a round that is scored deals the next one first. */
  round: (state) => playRound(stageOf(state) === "between" ? playOne(state) : state, () => false),
  /** The game played to its end. */
  over: (state) => playOn(HOOKS, state, GAME_STEPS),
  /** Played on to the bids of the last round: ten cards in each hand of a game of ten rounds, eight at eight players. */
  lastRound: (state) => (state.round >= roundsOf(state) ? state : playGame(state, (s) => s.round >= roundsOf(s) && stageOf(s) === "bid")),
  /** A score sheet of the whole game that leaves the first two seats tied for the highest total, and the extra round dealt (reading 4). */
  extraRound: (state) => {
    if (isOver(state)) return state
    const ctx = open(state)
    const { s } = ctx
    const n = s.seats.length
    s.sheet = tiedSheet(s)
    // the dealer of the last round, as the deal has moved from the round going on; the seat on their left deals the extra round
    const tenth = (((s.dealer + roundsOf(s) - s.round) % n) + n) % n
    s.round = roundsOf(s)
    s.dealer = tenth
    dealRound(ctx, roundsOf(s) + 1, firstLeaderOf(s))
    return close(ctx).state
  },
  /** The player of the turn is given the Tigress, to declare her a Pirate or an Escape. */
  tigressInHand: (state) => rig(state, (ctx, seat) => give(ctx, seat, isRole("tigress"))),
  /** Played on until the player of the turn must follow the lead suit and holds cards they cannot play. */
  mustFollow: (state) =>
    playGame(state, (s) => {
      const seat = stageOf(s) === "play" ? nextToPlayOf(s) : undefined
      return seat !== null && seat !== undefined && playableOf(s, seat).length < s.hands[seat]!.length
    }),
  /** The player who leads the next trick is given a Pirate and leads it, and the player after them is given the Skull King: +30 to take (no Mermaid in the trick). */
  kingTakesPirate: (state) => leadThenGive(state, "pirate", "skull-king"),
  /** The player who leads the next trick is given the Skull King and leads him, and the player after them is given a Mermaid: +40 to take. */
  mermaidTakesKing: (state) => leadThenGive(state, "skull-king", "mermaid"),
  /** At two players, played on until Graybeard's ghost has taken a trick and leads the next one; nothing at three players or more. */
  ghostLeads: (state) => (hasGhost(state) ? playGame(state, (s) => s.trick[0]?.seat === null) : state),
}
