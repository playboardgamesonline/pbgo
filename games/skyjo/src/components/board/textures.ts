"use client"

import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, gameCloth, loadEach, pictureLoader, standIn, type SurfaceProps } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces of Sanity are 296 by 476) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face. The faces are SVG files, drawn at this size, so a card stays sharp however big it is on the screen, and the memory it costs stays small */
const ACROSS = 640

const pictures = pictureLoader(async ({ faces, back }: { faces: ClientCatalog["faces"]; back: string | null }) => {
  const [facePictures, backPicture] = await Promise.all([loadEach(Object.keys(faces), (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)), cardPicture(back, CARD_SIZE, ACROSS)])
  return { faces: facePictures, back: backPicture }
})

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: string) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: card back]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn.
 * Every picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back } = use(pictures({ faces: catalog.faces, back: catalog.backUrl }))
  return {
    face: (key) => faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("card back") }),
  }
}

/**
 * The table, the owner's recipe (2026-12-14: Skyjo's table is tiles): the turquoise of its box itself, its hue, a little deeper and calmer (#188e8d: the cyan of the box front, #01e5e4, at 72 % of its lightness and saturation; the owner, 2026-12-15: "la couleur de la boîte", then "pas aussi clair et pétillant"), flat, laid as a mosaic of uneven tiles with fine light joints, the tiles of the faces of its cards, under the felt and the wear of every game's table (`gameCloth`); the
 * screen vignette goes on the `Table`
 */
export const SKYJO_SURFACE: SurfaceProps = gameCloth("#188e8d", { kind: "mosaic", cells: 14, shade: 0.03, crack: 0.035, seed: 7 }, "glass")
