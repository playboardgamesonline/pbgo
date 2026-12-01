import { type CardKey, CARDS, type ColorKey, type Face, legalPlays, type PlayerView, type PlayRefusal, playRefusal, setValue } from "@odin/engine"
import type { CardState } from "@pbgo/table"
import { fill, type Vocabulary } from "../../lib/words"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: `legalPlays` and `playRefusal` of the engine say which cards may be played together, and the board never sends a
 * play the engine would refuse. A choice between objects is made by pressing the objects: the cards of the hand are picked one by one (several at a time, rulebook p. 1), then the set is played by pressing the middle of the table, where it goes, and when the set
 * in the middle has several cards, by pressing the card of it that is taken back. A button is for the actions with no object: passing, and dealing the next hand.
 */

/** What the viewer has picked so far: the cards of their hand they mean to play, by id, in the order they were picked */
export type Choice = { cards: number[] }

export const NO_CHOICE: Choice = { cards: [] }

/** A play the viewer can send now: the cards picked, the value they make, and whether it empties the hand (nothing is taken back then, and the hand ends) */
export type Play = { cards: number[]; value: number; empties: boolean }

/**
 * How the set in the middle is pressed once a play is ready, on a set: `one` it has one card, which is taken back (pressing the middle plays and takes it); `choose` it has several, and the card pressed is the one taken back, the rest discarded; `none` the play
 * empties the hand, and nothing is taken back (pressing the middle plays).
 */
export type Take = "one" | "choose" | "none"

/**
 * What the board offers now.
 * - `none`: nothing to do (not the viewer's move, a spectator).
 * - `lead`: the viewer starts a round, in the empty middle: one card, or the whole hand when it is all of one number or one colour (`whole`). `play` is the play the cards picked make, ready to send by pressing the middle; `refusal` why the cards picked are not one yet.
 * - `follow`: the viewer plays on the set in the middle or passes. `canPlay` is false when nothing they hold beats it. `play`, `refusal` and how the middle is pressed (`take`) as above.
 * - `deal`: the hand is counted and the viewer deals the next one: a Deal button.
 */
export type Step =
  | { kind: "none" }
  | { kind: "lead"; whole: boolean; play: Play | null; refusal: PlayRefusal | null }
  | { kind: "follow"; canPlay: boolean; play: Play | null; refusal: PlayRefusal | null; take: Take }
  | { kind: "deal" }

/** The keys of the faces, in the order given */
const keysOf = (faces: readonly Face[]): CardKey[] => faces.map((face) => face.type)

/** Whether it is the viewer's turn to play a card or to pass: a lead or a play on the set in the middle */
function playing(view: PlayerView): boolean {
  const { me, phase } = view
  return !!me && (phase.kind === "lead" || phase.kind === "follow") && phase.player === me.id
}

/** Every play the viewer may make now, each as the ids of its cards: on a lead each card alone and the whole hand when it may be led at once, on a set every set of as many cards or one more that is worth more (`legalPlays` of the engine) */
export function playsOf(view: PlayerView): number[][] {
  const { me } = view
  if (!me || !playing(view)) return []
  return legalPlays(keysOf(me.hand), keysOf(view.middle?.cards ?? [])).map((indexes) => indexes.map((index) => me.hand[index]!.id))
}

/** Whether the cards `ids` are all of one play at least of `plays`: a choice that can still grow into a play, or is one */
const within = (plays: readonly number[][], ids: readonly number[]) => plays.some((play) => ids.every((id) => play.includes(id)))

/** The choice the view allows: the cards picked that are still in the hand and still part of a play, on the viewer's own turn; nothing picked otherwise. A turn that passed, or a card that left the hand, ends what was picked. */
export function validChoice(view: PlayerView, choice: Choice): Choice {
  if (choice.cards.length === 0) return choice
  const plays = playsOf(view)
  return plays.length > 0 && within(plays, choice.cards) ? choice : NO_CHOICE
}

/** What the board offers the viewer for what they have picked, in the view as it is */
export function stepOf(view: PlayerView, choice: Choice): Step {
  const { me, phase } = view
  if (!me) return { kind: "none" }
  if (phase.kind === "between") return phase.next === me.id ? { kind: "deal" } : { kind: "none" }
  if (!playing(view)) return { kind: "none" }
  const hand = keysOf(me.hand)
  const middle = keysOf(view.middle?.cards ?? [])
  const picked = me.hand.filter((face) => choice.cards.includes(face.id))
  const refusal = picked.length === 0 ? null : playRefusal(hand, keysOf(picked), middle)
  const play = picked.length > 0 && refusal === null ? { cards: picked.map((face) => face.id), value: setValue(keysOf(picked)), empties: picked.length === me.hand.length } : null
  if (phase.kind === "lead") return { kind: "lead", whole: me.wholeHand, play, refusal }
  const take: Take = play?.empties ? "none" : middle.length === 1 ? "one" : "choose"
  return { kind: "follow", canPlay: me.canPlay, play, refusal, take }
}

/**
 * How a card of the viewer's hand stands: picked, or a card that can be picked (alone, or with the ones picked already, to make a play), or dark when no play the viewer may make holds it. Nothing to do with it off their turn. A card that cannot join the
 * cards picked but can start a play of its own can be pressed too: it starts the choice again.
 */
export function handState(view: PlayerView, choice: Choice, face: Face, busy = false): CardState {
  if (busy || !playing(view)) return "base"
  if (choice.cards.includes(face.id)) return "selected"
  return within(playsOf(view), [face.id]) ? "interactive" : "disabled"
}

/** What the viewer sends, by the engine's actions, the id of the player left out (the platform puts the player in) */
export type ClientAction = { type: "play"; cards: number[]; pick?: number } | { type: "pass" } | { type: "deal" }

/** What pressing something does: it changes what is picked (`choose`), or it sends a move (`send`) */
export type Press = { kind: "choose"; choice: Choice } | { kind: "send"; action: ClientAction }

/**
 * What pressing a card of the hand does on the viewer's turn: a card picked is put back; a card that makes a play with the cards picked joins them; a card that does not, but makes a play of its own, starts the choice again with it. Nothing for a card that
 * no play holds.
 */
export function pressHand(view: PlayerView, choice: Choice, face: Face): Press | null {
  if (!playing(view)) return null
  if (choice.cards.includes(face.id)) return { kind: "choose", choice: { cards: choice.cards.filter((id) => id !== face.id) } }
  const plays = playsOf(view)
  if (within(plays, [...choice.cards, face.id])) return { kind: "choose", choice: { cards: [...choice.cards, face.id] } }
  return within(plays, [face.id]) ? { kind: "choose", choice: { cards: [face.id] } } : null
}

/**
 * What pressing the middle of the table does once a play is ready: on a lead the cards picked are played; on a set they are played on it, and the card taken back is the one pressed when the set has several (`choose`), the only one when it has one (left out of
 * the action: the engine takes it), and none when the play empties the hand. Nothing while no play is ready.
 */
export function pressMiddle(step: Step, pressed?: Face): Press | null {
  if ((step.kind !== "lead" && step.kind !== "follow") || !step.play) return null
  const cards = step.play.cards
  if (step.kind === "follow" && step.take === "choose") return pressed ? { kind: "send", action: { type: "play", cards, pick: pressed.id } } : null
  return { kind: "send", action: { type: "play", cards } }
}

/** What the viewer is told to do, in the game's words, for the ticker: nothing when there is nothing to press but a button that says it itself (Deal) */
export function promptOf(step: Step, words: Vocabulary): string | null {
  switch (step.kind) {
    case "lead":
      if (step.play) return words.playLead
      if (step.refusal === "LEAD_ONE_CARD") return words.leadWhole
      return step.whole ? words.pickLeadWhole : words.pickLead
    case "follow":
      if (!step.canPlay) return words.cannotPlay
      if (step.play) return step.take === "choose" ? words.takeChoose : step.take === "one" ? words.takeOne : words.playLast
      if (step.refusal === "WRONG_COUNT") return words.wrongCount
      if (step.refusal === "TOO_LOW") return words.tooLow
      return words.pickFollow
    default:
      return null
  }
}

/** The name of a card, spoken: its colour (the name of its `color` document) and its number, in the game's words */
export function cardName(face: Face, words: Vocabulary, colors: Record<ColorKey, string>): string {
  const { color, number } = CARDS[face.type]
  return fill(words.cardName, { color: colors[color], number })
}
