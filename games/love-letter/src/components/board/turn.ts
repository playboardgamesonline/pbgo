import { CARDS, type CharacterKey, type Face, GUESSES, type PlayerView } from "@love-letter/engine"
import type { Vocabulary } from "../../lib/words"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: `me.playable` says which cards can be played (the Countess rule) and `phase.targets` which players can be
 * picked, and the board never offers a move the engine would refuse. A card is played in two presses (the owner's call, 2026-12-13): a press on a card of the hand picks it, which raises it so that its text is read, and a press on the middle of the table lays it
 * there. A card that picks nobody is played then; one that picks a player lies in front of the viewer until that player is pressed, by their cards. A Guard's player is pressed by their cards too, and once they are chosen the character it names is one of the values in
 * a row of medallions in front of them, which plays the Guard when pressed. After a Chancellor, the cards that go back under the deck are pressed one after the other, in the order they go under it, and then the deck. A button is for the one action with no object: dealing.
 */

/** What the viewer has picked so far: a card of their hand, whether it was laid in the middle already (a card that picks a player, waiting for it), for a Guard the player it picks, and after a Chancellor the cards that go back under the deck, in the order they were pressed */
export type Choice = { card: number | null; laid?: boolean; target?: string | null; bottom?: readonly number[] }

export const NO_CHOICE: Choice = { card: null }

/**
 * What the board offers now.
 * - `none`: nothing to do (not the viewer's move, a spectator, a player who is out).
 * - `pick`: on their turn, a card of the hand to play. `forced`: the Countess is the only one that can be played. `selected`: the card picked, raised in the hand, which a press on the middle of the table plays (or lays there until its player is pressed).
 * - `target`: the card laid (a Priest, a Baron, a King, a Prince) picks a player: `targets` are the ones that can be picked, the viewer included for a Prince (`self`), pressed on the table.
 * - `name`: a Guard is laid: its player is pressed by their cards among `targets` (`target`, chosen already when there is one), then the character it names is pressed in the row of medallions in front of them, which plays the Guard.
 * - `keep`: a Chancellor was played: the cards that go back under the deck, `bottom` pressed so far (in order), `need` of them in all.
 * - `order`: the cards are picked: a press on the deck puts the `bottom` under it, the first one first, and the viewer keeps `kept`.
 * - `deal`: the round is counted and the viewer takes the first turn of the next one: a Deal button.
 */
export type Step =
  | { kind: "none" }
  | { kind: "pick"; forced: boolean; selected: Face | null }
  | { kind: "target"; card: Face; targets: string[]; self: boolean }
  | { kind: "name"; card: Face; targets: string[]; target: string | null }
  | { kind: "keep"; bottom: Face[]; need: number }
  | { kind: "order"; kept: Face; bottom: Face[] }
  | { kind: "deal" }

const faceIn = (faces: readonly Face[], id: number | null) => (id === null ? undefined : faces.find((face) => face.id === id))

/** Whether a card has to wait in the middle until a player is pressed: it picks a player, and somebody can be picked (the Prince always can: it picks its own player at the least) */
function needsPlayer(card: Face, targets: readonly string[]): boolean {
  const rule = CARDS[card.type].target
  return rule === "any" || (rule === "other" && targets.length > 0)
}

/** The cards of the hand pressed after a Chancellor, in the order they were pressed: the ids that are not in the hand any more are left out */
const bottomOf = (hand: readonly Face[], choice: Choice): Face[] => (choice.bottom ?? []).flatMap((id) => faceIn(hand, id) ?? [])

/** What the board offers the viewer for what they have picked, in the view as it is: a choice that no longer fits the view (the card left the hand, the turn passed) offers what it offered before it. */
export function stepOf(view: PlayerView, choice: Choice): Step {
  const { me, phase } = view
  if (!me) return { kind: "none" }
  // the next round is dealt by the clock of the break; only a round that ended with no clock is still dealt by the player who takes the first turn
  if (phase.kind === "between") return !phase.clock && phase.next === me.id ? { kind: "deal" } : { kind: "none" }
  if (phase.kind === "keep") {
    if (phase.player !== me.id) return { kind: "none" }
    const need = Math.max(0, me.hand.length - 1)
    const bottom = bottomOf(me.hand, choice).slice(0, need)
    const kept = me.hand.find((face) => !bottom.includes(face))
    if (bottom.length < need || !kept) return { kind: "keep", bottom, need }
    return { kind: "order", kept, bottom }
  }
  if (phase.kind !== "turn" || phase.player !== me.id) return { kind: "none" }
  const forced = me.playable.length < me.hand.length
  const card = faceIn(me.hand, choice.card)
  if (!card || !me.playable.includes(card.id)) return { kind: "pick", forced, selected: null }
  if (!choice.laid || !needsPlayer(card, phase.targets)) return { kind: "pick", forced, selected: card }
  if (CARDS[card.type].target === "any") return { kind: "target", card, targets: [me.id, ...phase.targets], self: true }
  if (card.type === "guard") {
    const target = choice.target && phase.targets.includes(choice.target) ? choice.target : phase.targets.length === 1 ? phase.targets[0]! : null
    return { kind: "name", card, targets: phase.targets, target }
  }
  return { kind: "target", card, targets: phase.targets, self: false }
}

/** The choice the view allows: the one given when it still fits, else nothing picked. A card that left the hand, a turn that passed, or a card that cannot be played now end what was picked; a card laid that picks nobody now goes back to being picked in the hand. */
export function validChoice(view: PlayerView, choice: Choice): Choice {
  if (choice.card === null && !choice.bottom?.length) return choice
  const { me, phase } = view
  if (!me || (phase.kind !== "turn" && phase.kind !== "keep") || phase.player !== me.id) return NO_CHOICE
  if (phase.kind === "keep") {
    const bottom = choice.bottom ?? []
    return choice.card === null && bottom.every((id) => faceIn(me.hand, id)) ? choice : NO_CHOICE
  }
  const card = faceIn(me.hand, choice.card)
  if (!card || !me.playable.includes(card.id) || choice.bottom?.length) return NO_CHOICE
  if (choice.laid && !needsPlayer(card, phase.targets)) return { card: card.id }
  return choice
}

/** Whether the viewer can press a card of their hand now: to pick it to play, or after a Chancellor to put it back under the deck */
export function pressable(view: PlayerView, face: Face): boolean {
  const { me, phase } = view
  if (!me || !me.hand.some((held) => held.id === face.id)) return false
  if (phase.kind === "keep") return phase.player === me.id
  return phase.kind === "turn" && phase.player === me.id && me.playable.includes(face.id)
}

/** What the viewer sends, by the engine's actions, the id of the player left out (the platform puts the player in) */
export type ClientAction =
  | { type: "play"; card: number; target?: string; guess?: CharacterKey }
  | { type: "keep"; card: number; bottom: number[] }
  | { type: "deal" }

/** A card played: with the player it picks, and the character a Guard names, when it has them */
export function playAction(card: Face, target?: string, guess?: CharacterKey): ClientAction {
  return { type: "play", card: card.id, ...(target === undefined ? {} : { target }), ...(guess === undefined ? {} : { guess }) }
}

/** The card kept after a Chancellor, and the others under the deck, the first one first, so the last of them is the last card of the deck */
export function keepAction(kept: Face, bottom: readonly Face[]): ClientAction {
  return { type: "keep", card: kept.id, bottom: bottom.map((face) => face.id) }
}

/** What pressing something does: it changes what is held (`choose`), or it sends a move (`send`) */
export type Press = { kind: "choose"; choice: Choice } | { kind: "send"; action: ClientAction }

/**
 * What pressing a card of the hand does. On the viewer's turn, it picks the card (raised in the hand, to be read), or puts it back when it is the one picked, and a card laid in the middle goes back to the hand when it is pressed: nothing is played by a card of the hand, the
 * middle of the table plays it (`pressMiddle`). After a Chancellor, a card pressed goes back under the deck after the ones pressed before it, and pressed again it does not; once they are all picked, a card pressed takes the place of the last one. Nothing for a card that cannot be pressed.
 */
export function pressCard(view: PlayerView, choice: Choice, face: Face): Press | null {
  const { me, phase } = view
  if (!me || !pressable(view, face)) return null
  if (phase.kind === "keep") {
    const bottom = choice.bottom ?? []
    if (bottom.includes(face.id)) return { kind: "choose", choice: { card: null, bottom: bottom.filter((id) => id !== face.id) } }
    const need = Math.max(0, me.hand.length - 1)
    if (need === 0) return null
    return { kind: "choose", choice: { card: null, bottom: bottom.length < need ? [...bottom, face.id] : [...bottom.slice(0, need - 1), face.id] } }
  }
  if (phase.kind !== "turn") return null
  if (choice.card === face.id) return { kind: "choose", choice: NO_CHOICE }
  return { kind: "choose", choice: { card: face.id } }
}

/** What pressing the middle of the table does while a card is picked: a card that picks nobody is played (and so is one that picks another player when nobody can be picked: it has no effect), any other lies there until its player is pressed. Nothing while no card is picked */
export function pressMiddle(view: PlayerView, step: Step): Press | null {
  if (step.kind !== "pick" || !step.selected || view.phase.kind !== "turn") return null
  const card = step.selected
  return needsPlayer(card, view.phase.targets) ? { kind: "choose", choice: { card: card.id, laid: true } } : { kind: "send", action: playAction(card) }
}

/** What pressing the deck does once the cards that go back under it are picked: they go under it, the first pressed first, and the viewer keeps the last card. Nothing before */
export const pressDeck = (step: Step): Press | null => (step.kind === "order" ? { kind: "send", action: keepAction(step.kept, step.bottom) } : null)

/** What pressing a player does while one is to be chosen on the table: the card picked (a Priest, a Baron, a King, a Prince) is played with them */
export const pressPlayer = (step: Extract<Step, { kind: "target" }>, id: string): Press => ({ kind: "send", action: playAction(step.card, id) })

type Naming = Extract<Step, { kind: "name" }>

/** What pressing a player does while a Guard is picked: they are the player it picks, and pressed again they are not any more */
export const pickPlayer = (step: Naming, id: string): Press => ({ kind: "choose", choice: { card: step.card.id, laid: true, target: step.target === id && step.targets.length > 1 ? null : id } })

/** What pressing a value of the row does while a Guard is picked: the Guard is played, naming that character to the player chosen; nothing while no player is chosen, nor for the Guard itself */
export const pressGuess = (step: Naming, type: CharacterKey): Press | null =>
  step.target && GUESSES.includes(type) ? { kind: "send", action: playAction(step.card, step.target, type) } : null

/** What the viewer is told to do, in the game's words, for the ticker: nothing when there is nothing to press but a button that says it itself (Deal) */
export function promptOf(step: Step, words: Vocabulary): string | null {
  switch (step.kind) {
    case "pick":
      return step.forced && !step.selected ? words.mustPlayCountess : words.pickCard
    case "target":
      return step.self ? words.chooseAny : words.chooseOther
    case "name":
      return step.target ? words.nameCharacter : words.chooseOther
    case "keep":
      return words.keepOne
    case "order":
      return words.putBack
    default:
      return null
  }
}

/**
 * The ids by which the lens knows the cards that are on the table now, for the board to let go of a card that has gone (a card that is played, a choice that ends, a reveal that is over gets no pointer-out event): the faces in the hands and the play areas, the hand of the viewer, the cards
 * laid down and set aside face up, by their id in the game; the two faces of a reveal take negative numbers of their own (`-100` and `-101`).
 */
export function lensIds(view: PlayerView, revealing: boolean): Set<number> {
  const ids = new Set<number>()
  for (const player of view.players) for (const face of [...player.area, ...(player.hand ?? [])]) ids.add(face.id)
  for (const face of [...(view.me?.hand ?? []), ...view.faceUp]) ids.add(face.id)
  if (revealing) for (const id of [-100, -101]) ids.add(id)
  return ids
}
