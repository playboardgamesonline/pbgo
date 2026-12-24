"use client"

import { type CardNumber, NUMBERS } from "@trio/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card (the faces and the back of Sanity are 378 by 591, the black border of the printed card included) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the width of the pictures */
const ACROSS = 378

const pictures = pictureLoader(async ({ faces, back }: { faces: ClientCatalog["faces"]; back: string | null }) => {
  const [facePictures, backPicture] = await Promise.all([loadEach(NUMBERS, (number) => cardPicture(faces[number], CARD_SIZE, ACROSS)), cardPicture(back, CARD_SIZE, ACROSS)])
  return { faces: facePictures, back: backPicture }
})

export type Faces = {
  /** The texture of the face of a number, the same for its three copies: its picture from Sanity, or a stand-in that says `[missing: card-<n>]` */
  face: (number: CardNumber) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every picture Sanity does not have
 * shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back } = use(pictures({ faces: catalog.faces, back: catalog.backUrl }))
  return {
    face: (number) => faces[number] ?? standIn(`card-${number}`, CARD_SIZE, { label: missing(`card-${number}`) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}
