"use client"

import { PILES, TOTAL, valueOf, type Way } from "@the-game/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

export const CARD_SIZE: CardSize = CARD

/** Pixels across a card: the numbers stay sharp when a card is held near */
const ACROSS = 640

const VALUES = Array.from({ length: TOTAL }, (_, i) => i + 2)
const WAYS = [...new Set(PILES)]

const pictures = pictureLoader(async ({ faces, starts, back }: ClientCatalog) => {
  const [cards, ends, behind] = await Promise.all([
    loadEach(VALUES, (value) => cardPicture(faces[value] ?? null, CARD_SIZE, ACROSS)),
    loadEach(WAYS, (way) => cardPicture(starts[way], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
  ])
  return { cards, ends, behind }
})

export type Faces = { face: (card: number) => Texture; start: (way: Way) => Texture; back: Texture }

/** The pictures of the cards. It suspends until they are all in; one that Sanity does not have shows its key in its place */
export function useFaces(catalog: ClientCatalog): Faces {
  const { cards, ends, behind } = use(pictures(catalog))
  const gap = (key: string) => standIn(key, CARD_SIZE, { label: missing(key) })
  return {
    face: (card) => cards[valueOf(card)] ?? gap(`cards.${valueOf(card)}.image`),
    start: (way) => ends[way] ?? gap(way === "up" ? "game.startUp" : "game.startDown"),
    back: behind ?? gap("game.cardBack"),
  }
}
