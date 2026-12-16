import { autoPlayFor } from "./autoplay"
import { CARDS, GOAT } from "./catalogue"
import { type Ctx, type Phase, close, handOf, isOver, keyOf, open, phaseOf, waitingFor } from "./machine"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only. `turn`, `round`, `hand` and `over` play for the player the game waits for, as an absent player would be;
 * the two rigs reach a situation of the board at once. A rig acts only at the moment it names, for the player whose turn it is, and moves cards without making one
 * up: every command leaves a state the rules could have reached, and a game that is over is left as it is.
 */

/** Guards against a loop that does not end: a round takes a few dozen moves at most, a deal a few hundred, a game a few thousand. */
const ROUND_STEPS = 1_000
const DEAL_STEPS = 5_000
const GAME_STEPS = 50_000

/** The game goes one step further: the player it waits for is played for (a whole turn). */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Plays on until the round is over: the middle is cleared, or the deal ends. A round not yet started is led first. */
function finishRound(state: State): State {
  let s = state
  if (phaseOf(s) === "lead") s = playOne(s)
  for (let i = 0; i < ROUND_STEPS && phaseOf(s) === "follow"; i++) s = playOne(s)
  return s
}

/** Plays on until the deal is over (the next one is dealt), or the game. */
function finishDeal(state: State): State {
  let s = state
  const deals = s.scores.length
  for (let i = 0; i < DEAL_STEPS && !isOver(s) && s.scores.length === deals; i++) s = playOne(s)
  return s
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = playOne(s)
  return s
}

/** Runs `change` on a copy of the state, for the player whose turn it is, at the moments `when` names; any other moment is left as it is. */
function edit(state: State, when: readonly Phase[], change: (ctx: Ctx, seat: number) => void): State {
  const ctx = open(state)
  if (when.includes(phaseOf(ctx.s))) change(ctx, ctx.s.turn)
  return close(ctx).state
}

/**
 * The leader's hand becomes all of one colour, the colour of its first card, and keeps its size: each card of another colour is swapped with a card of that colour
 * from another hand, else from the cards set aside, else from the discard. A colour has nine cards and a hand nine at most, so there are always enough.
 */
function oneColorHand(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const hand = handOf(s, seat)
  const [first] = hand
  if (first === undefined) return
  // the colour of its first numbered card: the Goat is of any colour and stays, Thor is of none and is swapped like a card of another colour
  const color = hand.map((id) => CARDS[keyOf(s, id)].color).find((c) => c !== null)
  if (color === undefined) return
  const ofColor = (id: number) => CARDS[keyOf(s, id)].color === color
  const fits = (id: number) => ofColor(id) || keyOf(s, id) === GOAT
  const piles = [...s.hands.filter((_, other) => other !== seat), s.aside, s.discard]
  for (const [index, id] of hand.entries()) {
    if (fits(id)) continue
    const pile = piles.find((cards) => cards.some(ofColor))
    if (pile === undefined) return
    const at = pile.findIndex(ofColor)
    hand[index] = pile[at]!
    pile[at] = id
  }
}

/** The player of the turn holds one card, the first of their hand; the others are discarded, as if they had been played before. */
function oneCardLeft(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const hand = handOf(s, seat)
  s.discard.push(...hand.splice(1))
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The current turn is played out. */
  turn: playOne,
  /** The round is played out: the middle is cleared, or the deal ends. */
  round: finishRound,
  /** The deal is played out to its points. */
  hand: finishDeal,
  /** The game is played to the end. */
  over: finishGame,
  /** At the start of a round, the leader holds a hand all of one colour: they may play it all at once and end the deal. */
  wholeHand: (state) => edit(state, ["lead"], oneColorHand),
  /** In a deal, the player of the turn holds one card: playing it ends the deal. */
  lastCard: (state) => edit(state, ["lead", "follow"], oneCardLeft),
}
