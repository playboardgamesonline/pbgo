"use client"

import { FULL_DECK } from "@tarot/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card (the faces and the back of Sanity are 709 by 1335: the tall cards of the French tarot) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the size of the pictures */
const ACROSS = 709

const IDS = FULL_DECK.map((card) => card.id)

/** What the pictures of the table are loaded from: the addresses of the catalog */
type Addresses = { faces: ClientCatalog["faces"]; back: string | null }

const pictures = pictureLoader(async ({ faces, back }: Addresses) => {
  const [facePictures, backPicture] = await Promise.all([loadEach(IDS, (id) => cardPicture(faces[id] ?? null, CARD_SIZE, ACROSS)), cardPicture(back, CARD_SIZE, ACROSS)])
  return { faces: facePictures, back: backPicture }
})

export type Faces = {
  /** The texture of the face of a card, by the engine's id: its picture from Sanity, or a stand-in that says `[missing: <id>]` */
  face: (id: string) => Texture
  /** The back of the 78 cards: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn. Every card Sanity does not
 * have shows as a stand-in with its id on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const loaded = use(pictures({ faces: catalog.faces, back: catalog.backUrl }))
  return {
    face: (id) => (loaded.faces as Record<string, Texture | null>)[id] ?? standIn(id, CARD_SIZE, { label: missing(id) }),
    back: loaded.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}
