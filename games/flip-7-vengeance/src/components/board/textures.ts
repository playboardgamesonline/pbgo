"use client"

import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, type FlatPicture, flatPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces of Sanity are 652 by 1024) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face. The faces are SVG files, drawn at this size, so a card stays sharp however big it is on the screen, and the memory it costs stays small */
const ACROSS = 640

/** Pixels across a sticker. The two of them are SVG files, drawn at this size: sharp from a few cards wide to a few more */
const STICKER_ACROSS = 1024

const pictures = pictureLoader(async ({ faces, back, bust, bonus }: { faces: ClientCatalog["faces"]; back: string | null; bust: string | null; bonus: string | null }) => {
  const [facePictures, backPicture, bustSticker, bonusSticker] = await Promise.all([
    loadEach(Object.keys(faces), (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    flatPicture(bust, STICKER_ACROSS),
    flatPicture(bonus, STICKER_ACROSS),
  ])
  return { faces: facePictures, back: backPicture, stickers: { bust: bustSticker, bonus: bonusSticker } }
})

export type Faces = {
  /** The texture of the face of a card, by its key in the engine's catalogue: its picture from Sanity, or a stand-in that says `[missing: <key>]` */
  face: (key: string) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: card back]` */
  back: Texture
  /** The two stickers that lie on the table over a line: the BUST! stamp and the "+15 point bonus" badge, each null while the `game` document has none (nothing is drawn then) */
  stickers: { bust: FlatPicture | null; bonus: FlatPicture | null }
}

/**
 * The faces and the back of the cards, and the two stickers, from the pictures of the catalog: Flip 7's (`games/flip-7/src/components/board/textures.ts`), as it is. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half drawn.
 * Every picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back, stickers } = use(pictures({ faces: catalog.faces, back: catalog.backUrl, bust: catalog.bustUrl, bonus: catalog.bonusUrl }))
  return {
    face: (key) => faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("card back") }),
    stickers,
  }
}
