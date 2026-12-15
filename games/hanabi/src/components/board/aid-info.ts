import { copiesOf, type Color, type Face, FACES, type PlayerView, type Value } from "@hanabi/engine"
import { type AidInfo, countCards } from "@pbgo/core/lib/aid-info"
import type { SuitArt } from "../../lib/catalog"

const split = (face: Face) => {
  const [color, value] = face.split("-") as [Color, string]
  return { color, value: Number(value) as Value }
}

/**
 * What the aids tell a player of Hanabi (docs/engine/02-components/37-aids.md), all of it what the rules let them see: the discard pile, which anyone may look through (`discard-view`), and how many of each card they have not seen yet
 * (`cards-left`): the box less the discard, the fireworks and the hands they see, their own hand being among what they have not seen.
 */
export function aidInfoOf(view: PlayerView, suits: Record<Color, SuitArt>): AidInfo {
  const labelOf = (face: Face) => {
    const { color, value } = split(face)
    return { label: `${suits[color].name} ${value}`, color: suits[color].color }
  }
  const seen = new Map<Face, number>()
  const see = (face: Face | null) => face && seen.set(face, (seen.get(face) ?? 0) + 1)
  for (const card of view.discard) see(card.type)
  for (const firework of view.fireworks) for (const card of firework.cards) see(card.type)
  for (const hand of view.hands) if (hand.playerId !== view.me) for (const card of hand.cards) see(card.face)
  const left = FACES.flatMap((face) => {
    const of = copiesOf(split(face).value)
    const count = of - (seen.get(face) ?? 0)
    return count > 0 ? [{ ...labelOf(face), count, of }] : []
  })
  return { discard: countCards(view.discard.map((card) => labelOf(card.type))), left }
}
