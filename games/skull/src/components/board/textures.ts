"use client"

import { missing } from "@pbgo/core/lib/missing"
import { cardPicture, loadEach, makeFlatPiece, pictureLoader, regularOutline, roundedOutline, standIn } from "@pbgo/table"
import type { DiscType } from "@skull/engine"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog, DiscSet } from "../../lib/catalog"
import { SET_KEYS, SETS } from "../../lib/sets"
import { DISC, MAT } from "./layout"

const MAT_FACE = { width: MAT.size, height: MAT.size }

const pictures = pictureLoader((sets: ClientCatalog["sets"]) =>
  loadEach(SET_KEYS, async (key) => {
    const { back, flower, skull, mat, matFlower } = sets[key]
    const [discs, mats] = await Promise.all([Promise.all([back, flower, skull].map((url) => cardPicture(url, DISC))), Promise.all([mat, matFlower].map((url) => cardPicture(url, MAT_FACE)))])
    return { back: discs[0], flower: discs[1], skull: discs[2], mat: mats[0], matFlower: mats[1] }
  }),
)

export type Pictures = {
  /** A side of a disc of the player of a seat */
  disc: (seat: number, side: DiscType | "back") => Texture
  /** A mat shows its plain side, then its flower once its player has won a challenge */
  mat: (seat: number) => { top: Texture; bottom: Texture }
  /** The colour of the edge of a player's mat */
  color: (seat: number) => string
}

/** The discs and the mats, from the pictures of the catalog. It suspends until they are all in; a picture Sanity does not have shows as a stand-in that names it */
export function usePictures(catalog: ClientCatalog): Pictures {
  const loaded = use(pictures(catalog.sets))
  const picture = (seat: number, side: keyof DiscSet) => {
    const { key } = SETS[seat]!
    return loaded[key][side] ?? standIn(`${key}-${side}`, side === "mat" || side === "matFlower" ? MAT_FACE : DISC, { label: missing(`${key}.${side}`) })
  }
  return { disc: picture, mat: (seat) => ({ top: picture(seat, "mat"), bottom: picture(seat, "matFlower") }), color: (seat) => SETS[seat]!.color }
}

export const MAT_MODEL = makeFlatPiece({ name: "mat", outline: roundedOutline(regularOutline(4, Math.PI / 4), MAT.corner), height: MAT.height })

/** The place of a disc, as thin as a print: the back of a disc is drawn faintly on it where one is to be laid */
export const SLOT_MODEL = makeFlatPiece({ name: "disc-slot", outline: regularOutline(64), height: 0.005 })
