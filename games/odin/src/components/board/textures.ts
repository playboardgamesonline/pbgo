"use client"

import { CATALOGUE, type CardKey } from "@odin/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD, MIDDLE } from "./layout"

/** The size of a card of the game in world units: the same for every card (the faces and the back of Sanity are 338 by 676) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and the back: the size of the pictures */
const ACROSS = 338

/** Pixels across the mat: the size of the landscape of the rulebook (1980 by 1114) */
const MAT_ACROSS = 1980

const pictures = pictureLoader(async ({ faces, back, mat }: { faces: ClientCatalog["faces"]; back: string | null; mat: string | null }) => {
  const [facePictures, backPicture, matPicture] = await Promise.all([
    loadEach(CATALOGUE, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    cardPicture(mat, { width: MIDDLE.mat.width, height: MIDDLE.mat.depth }, MAT_ACROSS),
  ])
  return { faces: facePictures, back: backPicture, mat: matPicture }
})

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: CardKey) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
  /** The mat of the middle of the table, the landscape of the `game` document: null while Sanity has none, and the mat is then its colour */
  mat: Texture | null
}

/**
 * The faces and the back of the cards and the mat, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn. Every card Sanity does not have
 * shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back, mat } = use(pictures({ faces: catalog.faces, back: catalog.backUrl, mat: catalog.matUrl }))
  return {
    face: (key) => faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    mat,
  }
}
