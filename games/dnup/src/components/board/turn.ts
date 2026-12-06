import type { Face, PlayerView, SetRef } from "@dnup/engine"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: `me.moves` says which sets of each value can be played, which sets of the opponents a card can be added
 * to and which can be taken, and the board never offers a move the engine would refuse. A choice between objects is made by pressing the objects: the cards of the hand are pressed to pick a set (A) or the one card to add (B), and a set in front of an
 * opponent is pressed to add the card picked to it (B) or, with nothing picked that it takes, to take it (C). A pad is for the actions that have no object on the table: playing the cards picked (A), rotating the hand (D) and dealing the next round.
 */

/** The cards of the hand the viewer has picked, by id: cards of one active value, in the order they were picked */
export type Pick = readonly number[]

export const NO_PICK: Pick = []

/** What the viewer sends, by the engine's actions, the id of the player left out (the platform puts the player in) */
export type ClientAction =
  | { type: "play"; cards: number[] }
  | { type: "add"; card: number; target: string; area: number }
  | { type: "take"; target: string; area: number }
  | { type: "rotate" }
  | { type: "deal" }

/** What a set in front of an opponent offers now: nothing, to take it (C), or to add to it the card picked (B) */
export type SetOffer = "none" | "take" | "add"

/**
 * What the board offers now.
 * - `none`: nothing to do (not the viewer's move, a spectator, a game that is over).
 * - `turn`: the viewer's turn, for `area`: the cards of the hand that can be picked, whether the cards picked can be played (A), and the sets they can add the one card picked to (B) and take (C). Rotating (D) is always offered.
 * - `deal`: the round is over and the viewer won it: the pad that deals the next one.
 */
export type Step = { kind: "none" } | { kind: "turn"; area: number; pickable: ReadonlySet<number>; playable: boolean; adds: readonly SetRef[]; takes: readonly SetRef[] } | { kind: "deal" }

const sameSet = (a: SetRef, b: SetRef) => a.target === b.target && a.area === b.area

/** The faces of the hand that `pick` names, in the order of the pick */
const picked = (hand: readonly Face[], pick: Pick): Face[] => pick.flatMap((id) => hand.find((face) => face.id === id) ?? [])

/** The cards of the hand that can be picked on the viewer's turn: those of a value of which a set can be played, and those that can be added to a set. A card that can do neither is never offered */
function pickableOf(view: PlayerView): Set<number> {
  const moves = view.me?.moves
  if (!view.me || !moves) return new Set()
  const values = new Set(moves.play.map((option) => option.value))
  const added = new Set(moves.add.flatMap((option) => option.cards))
  return new Set(view.me.hand.filter((face) => values.has(face.value) || added.has(face.id)).map((face) => face.id))
}

/** The pick the view allows: the cards picked that are still in the hand and can still be picked, while it is the viewer's turn; nothing else. A card that left the hand, a turn that passed, a hand that was rotated end what was picked */
export function validPick(view: PlayerView, pick: Pick): Pick {
  if (pick.length === 0) return pick
  const pickable = pickableOf(view)
  const hand = view.me?.hand ?? []
  const faces = picked(hand, pick)
  const kept = faces.filter((face) => pickable.has(face.id))
  if (kept.length !== pick.length || kept.some((face) => face.value !== kept[0]!.value)) return NO_PICK
  return pick
}

/** What the board offers the viewer for what they have picked, in the view as it is */
export function stepOf(view: PlayerView, pick: Pick): Step {
  const { me, phase } = view
  if (!me) return { kind: "none" }
  // the next round is dealt by the clock of the break; only a round that ended with no clock is still dealt by its winner's board
  if (phase.kind === "between") return !phase.clock && phase.dealer === me.id ? { kind: "deal" } : { kind: "none" }
  if (phase.kind !== "turn" || phase.player !== me.id || !me.moves) return { kind: "none" }
  const moves = me.moves
  const faces = picked(me.hand, validPick(view, pick))
  const value = faces[0]?.value
  const playable = value !== undefined && moves.play.some((option) => option.value === value && option.sizes.includes(faces.length))
  const adds = faces.length === 1 ? moves.add.filter((option) => option.cards.includes(faces[0]!.id)).map(({ target, area }) => ({ target, area })) : []
  return { kind: "turn", area: phase.area, pickable: pickableOf(view), playable, adds, takes: moves.take }
}

/**
 * What pressing a card of the hand does to what is picked: a card picked is put back; a card of the value picked joins the pick; a card of another value starts a pick of its own. Nothing for a card that cannot be picked
 */
export function pressCard(view: PlayerView, pick: Pick, face: Face): Pick {
  const step = stepOf(view, pick)
  if (step.kind !== "turn" || !step.pickable.has(face.id)) return pick
  const now = validPick(view, pick)
  if (now.includes(face.id)) return now.filter((id) => id !== face.id)
  const first = picked(view.me!.hand, now)[0]
  return first && first.value === face.value ? [...now, face.id] : [face.id]
}

/** What a set in front of an opponent offers for the step: the card picked is added to it when it takes it (B), else it is taken (C) */
export function offerOf(step: Step, set: SetRef): SetOffer {
  if (step.kind !== "turn") return "none"
  if (step.adds.some((option) => sameSet(option, set))) return "add"
  return step.takes.some((option) => sameSet(option, set)) ? "take" : "none"
}

/** What pressing a set in front of an opponent sends: the card picked added to it (B), or the set taken (C); nothing when it offers neither */
export function pressSet(step: Step, pick: Pick, set: SetRef): ClientAction | null {
  const offer = offerOf(step, set)
  if (offer === "add") return { type: "add", card: pick[0]!, target: set.target, area: set.area }
  if (offer === "take") return { type: "take", target: set.target, area: set.area }
  return null
}

/** What the pad of A sends: the cards picked, played as a set, when the view allows it; nothing before */
export const pressPlay = (step: Step, pick: Pick): ClientAction | null => (step.kind === "turn" && step.playable ? { type: "play", cards: [...pick] } : null)

/** The other value of a card, the one at its bottom as it is held: the reminder under its active value (p. 1) */
export function inactiveValue(face: Face): number {
  const [top, bottom] = face.type.split("-").map(Number) as [number, number]
  return face.turned ? top : bottom
}

/**
 * The order the viewer's hand is held in, which is the board's and never a move (p. 1: "You may rearrange the cards in your hand as you wish at any time"): by active value, the lowest on the left, so that the cards of a value lie together and a set is
 * picked at a glance, then by the other value, then by id, the same on every render. The engine keeps the cards in the order they came, which tells nothing to anybody
 */
export function handOrder(hand: readonly Face[]): Face[] {
  return [...hand].sort((a, b) => a.value - b.value || inactiveValue(a) - inactiveValue(b) || a.id - b.id)
}
