import { type BonusTile, type Color, type HandCard, partsOf, type PendingBonus, type PlayerView, type Value } from "@hanabi/engine"
import { fill, type Vocabulary } from "../../lib/words"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: `can` says whether information can be given and a card discarded, and the board never offers a move the
 * engine would refuse. A choice between objects is made by pressing the objects: a card of the viewer's hand is picked by pressing it, then played by pressing the fireworks or discarded by pressing the discard pile; a teammate is picked by pressing their
 * cards, and what to tell them (a colour or a value) is chosen in the row that takes the foot of the screen, with the button that gives it. A card picked can also be moved in the hand or shifted out of line, at any moment, with the buttons of the foot of the
 * screen: neither has an object on the table.
 */

/** What is told: one colour or one value, never both (2019 booklet, p. 3) */
export type Told = { color: Color } | { value: Value }

/** What the viewer has picked: a card of their hand (by id), or a teammate and what they are about to be told */
export type Pick = { kind: "none" } | { kind: "card"; card: number } | { kind: "teammate"; player: string; told: Told | null }

export const NO_PICK: Pick = { kind: "none" }

/**
 * What the board offers now.
 * - `hand`: the viewer's cards can be pressed (picked): a seated player, while the game runs, on their turn or not, to move one or to shift it, and on their turn to play or discard it.
 * - `teammates`: the players whose cards can be pressed to give them a piece of information: every other player on the viewer's turn while a blue token is in the lid, nobody else.
 * - `play`, `discard`: a card is picked on the viewer's turn: the fireworks take it, and the discard pile too while the lid has room.
 * - `move`: a card is picked: it can be dragged to another place of the row, or out of line and back; `left` and `right` say whether there is a place that way.
 * - `clue`: a teammate is picked on the viewer's turn: what they can be told, and what is told so far. `free` when a bonus tile of 5 Flamboyants gives it (no blue token), and `only` the one kind of information the tile gives.
 * - `bonus`: the bonus tile the viewer turned and still applies (5 Flamboyants), with the cards of the discard pile it may take (none for a tile of information, whose teammates and clue say the rest).
 */
export type Offer = {
  myTurn: boolean
  hand: boolean
  teammates: string[]
  play: boolean
  discard: boolean
  move: { card: number; left: boolean; right: boolean; shifted: boolean } | null
  clue: { player: string; told: Told | null; free: boolean; only: "color" | "value" | null } | null
  bonus: { tile: BonusTile; cards: number[] } | null
}

const NOTHING: Offer = { myTurn: false, hand: false, teammates: [], play: false, discard: false, move: null, clue: null, bonus: null }

/** The bonus tile the viewer turned and still applies, or none */
export const ownBonus = (view: PlayerView): PendingBonus | null => (view.bonus && view.me !== null && view.bonus.player === view.me ? view.bonus : null)

/** The one kind of information a bonus tile gives, or none for a tile that gives none */
const freeClueOf = (tile: BonusTile | undefined): "color" | "value" | null => (tile === "colorClue" ? "color" : tile === "numberClue" ? "value" : null)

/** The viewer's own hand in the view, or none */
export const handOfViewer = (view: PlayerView): HandCard[] => (view.me ? (view.hands.find((hand) => hand.playerId === view.me)?.cards ?? []) : [])

/** The pick the view allows: the one given when it still fits, else nothing picked. A card that left the hand, a turn that passed, a lid with no blue token left end what was picked. */
export function validPick(view: PlayerView, pick: Pick): Pick {
  if (pick.kind === "none") return pick
  const over = view.results !== null || view.turn === null
  if (!view.me || over) return NO_PICK
  if (pick.kind === "card") return handOfViewer(view).some((card) => card.id === pick.card) ? pick : NO_PICK
  const myTurn = view.turn === view.me
  const canTell = view.can.clue || freeClueOf(ownBonus(view)?.tile) !== null
  if (!myTurn || !canTell || pick.player === view.me || !view.hands.some((hand) => hand.playerId === pick.player)) return NO_PICK
  return pick
}

/** What the board offers the viewer for what they picked, in the view as it is. A move on its way (`busy`) offers nothing: one move at a time */
export function offerOf(view: PlayerView, pick: Pick, busy = false): Offer {
  const me = view.me
  if (!me || busy || view.results !== null || view.turn === null) return NOTHING
  const myTurn = view.turn === me
  const hand = handOfViewer(view)
  const picked = validPick(view, pick)
  // a bonus tile turned holds the turn until it is applied: no card is played or discarded meanwhile, and a tile of information is given as a piece of information is, for free
  const bonus = ownBonus(view)
  const only = freeClueOf(bonus?.tile)
  const teammates = myTurn && (bonus ? only !== null : view.can.clue) ? view.hands.map((h) => h.playerId).filter((id) => id !== me) : []
  const offer: Offer = { myTurn, hand: hand.length > 0, teammates, play: false, discard: false, move: null, clue: null, bonus: bonus ? { tile: bonus.tile, cards: bonus.cards } : null }
  if (picked.kind === "card") {
    const at = hand.findIndex((card) => card.id === picked.card)
    offer.move = { card: picked.card, left: at > 0, right: at < hand.length - 1, shifted: hand[at]!.shifted }
    offer.play = myTurn && !bonus
    offer.discard = myTurn && !bonus && view.can.discard
  }
  if (picked.kind === "teammate") offer.clue = { player: picked.player, told: only && picked.told && !(only in picked.told) ? null : picked.told, free: bonus !== null, only }
  return offer
}

/** The cards of `cards` that a piece of information would point at: every card of that colour, or of that value. A multicolor card answers every colour (Avalanche of Colors), a black card none (Black Powder) */
export function pointedBy(cards: readonly HandCard[], told: Told): number[] {
  return cards
    .filter((card) => {
      if (!card.face) return false
      const { color, value } = partsOf(card.face)
      return "color" in told ? color === told.color || color === "multi" : value === told.value
    })
    .map((card) => card.id)
}

/** Whether two pieces of information are the same */
export const sameTold = (a: Told | null, b: Told | null) => (a === null || b === null ? a === b : "color" in a ? "color" in b && a.color === b.color : "value" in b && a.value === b.value)

/** What the viewer sends to the server; the platform puts the player in */
export type ClientAction =
  | { type: "clue"; target: string; color: Color }
  | { type: "clue"; target: string; value: Value }
  | { type: "play"; card: number }
  | { type: "discard"; card: number }
  | { type: "move"; card: number; position: number }
  | { type: "shift"; card: number; shifted: boolean }
  | { type: "bonus"; target: string; color: Color }
  | { type: "bonus"; target: string; value: Value }
  | { type: "bonus"; card: number }

/** The action of a piece of information: a blue token's, or the one a bonus tile gives for free (`free`) */
export const clueAction = (target: string, told: Told, free = false): ClientAction => {
  if (free) return "color" in told ? { type: "bonus", target, color: told.color } : { type: "bonus", target, value: told.value }
  return "color" in told ? { type: "clue", target, color: told.color } : { type: "clue", target, value: told.value }
}

/** Where a card of the viewer's hand is let go in their hand: the slot of the row, and in line or out of it */
export type HandPlace = { position: number; shifted: boolean }

/**
 * The action a card of the viewer's hand let go in their hand (`place`) asks for: let go in another slot it moves there, keeping whether it is shifted; let go in its own slot it is shifted out of line, or put back in it, as the place says. Nothing when
 * it is let go where it already is
 */
export function handDropAction(view: PlayerView, card: number, place: HandPlace): ClientAction | null {
  const hand = handOfViewer(view)
  const at = hand.findIndex((held) => held.id === card)
  if (at < 0 || place.position < 0 || place.position >= hand.length) return null
  if (place.position !== at) return { type: "move", card, position: place.position }
  if (place.shifted !== hand[at]!.shifted) return { type: "shift", card, shifted: place.shifted }
  return null
}

/** The viewer's hand as it would be once `card` is let go at `place`: what the row shows while the card is held over a place, and until the answer comes */
export function arrangedHand<T extends { id: number; shifted: boolean }>(hand: readonly T[], card: number, place: HandPlace | null): T[] {
  const at = hand.findIndex((held) => held.id === card)
  if (!place || at < 0 || place.position < 0 || place.position >= hand.length) return [...hand]
  const row = [...hand]
  const [held] = row.splice(at, 1)
  const shifted = place.position === at ? place.shifted : held!.shifted
  row.splice(place.position, 0, { ...held!, shifted })
  return row
}

/** The pick a press of a card of the viewer's hand gives: the card, or nothing when it was the one picked */
export const pressOwnCard = (pick: Pick, card: number): Pick => (pick.kind === "card" && pick.card === card ? NO_PICK : { kind: "card", card })

/** The pick a press of a teammate's cards gives: the teammate, with nothing told yet, or nothing when they were the one picked */
export const pressTeammate = (pick: Pick, player: string): Pick => (pick.kind === "teammate" && pick.player === player ? NO_PICK : { kind: "teammate", player, told: null })

/** The pick once what to tell is chosen in the row at the foot of the screen; chosen again, it is put back */
export const chooseTold = (pick: Pick, told: Told): Pick => (pick.kind === "teammate" ? { ...pick, told: sameTold(pick.told, told) ? null : told } : pick)

/** What the ticker says the viewer has to do, in the game's words: nothing when they have nothing to do */
export function promptOf(view: PlayerView, offer: Offer, words: Vocabulary, nickname: (id: string) => string, tileName: (tile: BonusTile) => string = (tile) => tile): string | null {
  if (offer.bonus && !offer.clue) return fill(words.bonusTile, { tile: tileName(offer.bonus.tile) })
  if (offer.clue) return fill(words.tellTeammate, { player: nickname(offer.clue.player) })
  if (offer.move && offer.myTurn) return offer.discard ? words.playOrDiscard : words.playOnly
  if (offer.move) return words.moveOwnCard
  if (offer.myTurn) return view.can.clue ? words.yourMove : words.noClueToken
  return null
}
