"use client"

import { ROLE_KEYS, type RoleKey } from "@the-werewolves-of-millers-hollow/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, loadEach, type MatLayer, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"

/** Width and height of a character card in world units */
export const CARD_SIZE: CardSize = { width: 1.4, height: 1.4 }

/** Pixels across a face and the back: the official round cards are about 389 pixels square */
const ACROSS = 389

const pictures = pictureLoader(async ({ faces, back }: { faces: ClientCatalog["faces"]; back: string | null }) => {
  const [facePictures, backPicture] = await Promise.all([loadEach(ROLE_KEYS, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)), cardPicture(back, CARD_SIZE, ACROSS)])
  return { faces: facePictures, back: backPicture }
})

export type Faces = {
  /** The face of a character: its official card from Sanity, or a stand-in that says `[missing: role-<key>]` */
  face: (role: RoleKey) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: cardBack]` */
  back: Texture
}

/**
 * The faces and the back of the cards, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded once the cards can be drawn. Every picture Sanity does not have shows as a stand-in with its key on it, never
 * a picture made here.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back } = use(pictures({ faces: catalog.faces, back: catalog.backUrl }))
  return {
    face: (role) => faces[role] ?? standIn(`role-${role}`, CARD_SIZE, { label: missing(`role-${role}`) }),
    back: back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
  }
}

/** The mat: a night-dark wood, with a pool of moonlight on the middle */
export const MAT_COLOR = "#0d0b0a"
export const MAT_LIGHT = { color: "#2a2630", radius: 22 }
export const MAT_LAYERS: MatLayer[] = [{ kind: "lattice", line: "#16130f", diamonds: 3, width: 2.5 }]
export const MAT_RESOLUTION = 256
