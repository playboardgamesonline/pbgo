import { JOKER, JOKER_MAX, JOKER_MIN, type PlayerView } from "@pili-pili/engine"
import type { CardState } from "@pbgo/table"
import { fill, type Vocabulary } from "../../lib/words"

/**
 * What the viewer can do now, and what they have picked: the rules of the board's presses, pure, so that the tests read them. The board holds no rule of the game: it sends what the viewer chose and the engine says
 * whether it is right. Every choice is select-then-target (`docs/engine/02-components/32-card-game-board.md`): a card of the hand is picked by a press (it rises a little), then the place it goes to is pressed, lit
 * while the pick can go there: the trick in the middle, or a player.
 */

/** What the viewer sends: the actions of the engine a player may send, without the player, which the platform puts in */
export type ClientAction =
  | { type: "bet"; amount: number }
  | { type: "pass"; cards: number[] }
  | { type: "partner"; target: string }
  | { type: "play"; card: number; value?: number }
  | { type: "swap"; target: string }
  | { type: "give"; card: number }

/** The cards of the hand the viewer has picked, in the order they were picked */
export type Choice = { cards: number[] }
export const NO_CHOICE: Choice = { cards: [] }

/**
 * What the board offers the viewer now.
 * - `bet`: their turn to bet: the numbers slide in at the top of the screen (`BetMoment`), the ones the rules leave them (`allowed`) can be pressed.
 * - `play`: a card to play: one of `playable` is picked, then the trick is pressed. With Together everybody chooses at once and may choose again (`chosen`, the card they chose).
 * - `pass`: Pass cards: `count` cards are picked, then `to`, the player they go to, is pressed; `sent` is what they gave while the others choose.
 * - `partner`: Partner: one of `targets` is pressed; `picked` is who they chose while the others choose.
 * - `pick`: Swap, the winner of the trick: one of `targets` is pressed, the player to swap a card with.
 * - `give`: Swap, one of the two: a card is picked, then `to`, the other one, is pressed; `sent` is the card they chose.
 * - `none`: nothing to do (another player's turn, a step that waits for others, between two rounds, a spectator).
 */
export type Step =
  | { kind: "none" }
  | { kind: "bet"; allowed: number[]; tricks: number }
  | { kind: "play"; playable: number[]; together: boolean; chosen: number | null }
  | { kind: "pass"; count: number; to: string; sent: number[] | null }
  | { kind: "partner"; targets: string[]; picked: string | null }
  | { kind: "pick"; targets: string[] }
  | { kind: "give"; to: string; sent: number | null }

const NONE: Step = { kind: "none" }

/** The player next to the viewer in a direction: the seat after them clockwise, the seat before counter-clockwise (reading "The direction of the arrows") */
function neighbourOf(view: PlayerView, id: string, direction: "cw" | "ccw"): string {
  const ids = view.players.map((player) => player.id)
  const seat = ids.indexOf(id)
  return ids[(seat + (direction === "cw" ? 1 : -1) + ids.length) % ids.length]!
}

/** What the viewer can do in `view` */
export function stepOf(view: PlayerView): Step {
  const me = view.me
  if (!me) return NONE
  const others = view.players.map((player) => player.id).filter((id) => id !== me.id)
  const { phase } = view
  switch (phase.kind) {
    case "bet":
      // nobody bets while the hands of Three seconds and Blind are being dealt
      return phase.player === me.id && view.look?.shown !== false ? { kind: "bet", allowed: phase.allowed, tricks: view.tricks } : NONE
    case "play":
      return me.playable.length > 0 ? { kind: "play", playable: me.playable, together: phase.player === null, chosen: me.chosen?.card ?? null } : NONE
    case "pass":
      return { kind: "pass", count: phase.count, to: neighbourOf(view, me.id, phase.direction), sent: me.passing }
    case "partner":
      return { kind: "partner", targets: others, picked: me.partner }
    case "pick":
      return phase.player === me.id ? { kind: "pick", targets: others } : NONE
    case "give":
      return phase.players.includes(me.id) ? { kind: "give", to: phase.players.find((id) => id !== me.id)!, sent: me.giving } : NONE
    default:
      return NONE
  }
}

/** The pick that still fits the view: the cards still in the hand and still allowed, the extra ones of a pass dropped. A pick that fits no step any more is dropped */
export function validChoice(view: PlayerView, choice: Choice): Choice {
  if (choice.cards.length === 0) return choice
  const step = stepOf(view)
  const held = new Set((view.me?.hand ?? []).map((card) => card.id))
  const keep = choice.cards.filter((card) => held.has(card) && selectable(step, card))
  const most = step.kind === "pass" ? step.count : 1
  const cards = keep.slice(-most)
  return cards.length === choice.cards.length ? choice : cards.length === 0 ? NO_CHOICE : { cards }
}

/** Whether a card of the hand can be picked in a step */
export function selectable(step: Step, card: number): boolean {
  if (step.kind === "play") return step.playable.includes(card)
  return step.kind === "pass" || step.kind === "give"
}

/** What a press does: a pick changed, an action sent, or the window of the Joker's value opened before the card is played */
export type Press = { kind: "choose"; choice: Choice } | { kind: "send"; action: ClientAction } | { kind: "joker"; card: number }

/** A press on a card of the hand: picked, or put back. A pass picks up to its count (the first picked goes when one more is pressed), the other steps one card */
export function pressHand(step: Step, choice: Choice, card: number): Press | null {
  if (!selectable(step, card)) return null
  if (choice.cards.includes(card)) return { kind: "choose", choice: { cards: choice.cards.filter((other) => other !== card) } }
  const most = step.kind === "pass" ? step.count : 1
  return { kind: "choose", choice: { cards: [...choice.cards, card].slice(-most) } }
}

/** Whether the trick in the middle takes the pick: a card to play is picked */
export const playReady = (step: Step, choice: Choice) => step.kind === "play" && choice.cards.length === 1

/**
 * A press on the trick in the middle with a card picked: it is played. The Joker opens the window of its value first; a card whose face the viewer does not see (Blind) is played as it is, and should it be the Joker it
 * is played at its strongest (`hiddenJokerValue`)
 */
export function pressTrick(view: PlayerView, step: Step, choice: Choice): Press | null {
  if (!playReady(step, choice)) return null
  const card = choice.cards[0]!
  const face = view.me?.hand.find((held) => held.id === card)
  if (face?.type === JOKER) return { kind: "joker", card }
  if (face && face.type === null) return { kind: "send", action: { type: "play", card, value: hiddenJokerValue(view) } }
  return { kind: "send", action: { type: "play", card } }
}

/** The value a card played blind carries, read only if it is the Joker: its strongest, 56, or 0 with Reversed (reading "Reversed"), as the engine plays an absent player's Joker when a trick is wanted */
export const hiddenJokerValue = (view: PlayerView) => (view.mission?.kind === "reversed" ? JOKER_MIN : JOKER_MAX)

/** The players that can be pressed now: the one a pass or a gift goes to once the cards are picked, every other player for a partner or a swap */
export function targetsOf(step: Step, choice: Choice): string[] {
  switch (step.kind) {
    case "pass":
      return choice.cards.length === step.count ? [step.to] : []
    case "give":
      return choice.cards.length === 1 ? [step.to] : []
    case "partner":
    case "pick":
      return step.targets
    default:
      return []
  }
}

/** A press on a player: the cards picked go to them, or they are chosen */
export function pressPlayer(step: Step, choice: Choice, id: string): Press | null {
  if (!targetsOf(step, choice).includes(id)) return null
  switch (step.kind) {
    case "pass":
      return { kind: "send", action: { type: "pass", cards: [...choice.cards] } }
    case "give":
      return { kind: "send", action: { type: "give", card: choice.cards[0]! } }
    case "partner":
      return { kind: "send", action: { type: "partner", target: id } }
    case "pick":
      return { kind: "send", action: { type: "swap", target: id } }
    default:
      return null
  }
}

/** How a card of the viewer's hand stands: picked, can be picked, cannot be played now (Highest or lowest), or as it is */
export function handState(step: Step, choice: Choice, card: number, busy: boolean): CardState {
  if (busy) return "base"
  if (choice.cards.includes(card)) return "selected"
  // what the viewer sent in a step where they may choose again stays lifted until another pick replaces it
  if (choice.cards.length === 0 && ((step.kind === "pass" && step.sent?.includes(card)) || (step.kind === "give" && step.sent === card) || (step.kind === "play" && step.chosen === card))) return "selected"
  if (step.kind === "play") return step.playable.includes(card) ? "interactive" : "disabled"
  return step.kind === "pass" || step.kind === "give" ? "interactive" : "base"
}

/** What the ticker reads out to a screen reader for the step (never drawn: the banner writes no instruction) */
export function promptOf(step: Step, words: Vocabulary): string | null {
  switch (step.kind) {
    case "bet":
      return words.promptBet
    case "play":
      return words.promptPlay
    case "pass":
      return fill(words.promptPass, { count: step.count })
    case "partner":
      return words.promptPartner
    case "pick":
      return words.promptPick
    case "give":
      return words.promptGive
    default:
      return null
  }
}
