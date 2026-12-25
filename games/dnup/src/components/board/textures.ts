"use client"

import type { CardKey } from "@dnup/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, type FlatPicture, flatPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import { ACTION_FIELDS, ACTIONS, type ActionKey, CARD_KEYS, type ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** Width and height of a card in world units: the same for every card of the game (the faces and the back of Sanity are 192 by 296) */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face. The faces are SVG files that hold a picture of 192 by 296, drawn at twice that, so that a card is as sharp as its picture on a big screen and costs no more memory than it needs */
const ACROSS = 384

/** The proportions of a pictogram of an action, the owner's files: 152 by 65 */
export const ACTION_ASPECT = 152 / 65

/** Pixels across the mat at the most: it is seen whole and big, so its picture is kept at a size a big screen shows sharp */
const MAT_ACROSS = 2400

/** Pixels across a pictogram of an action at the most */
const ACTION_ACROSS = 456

const pictures = pictureLoader(async ({ faces, back, mat, actions }: { faces: ClientCatalog["faces"]; back: string | null; mat: string | null; actions: ClientCatalog["actions"] }) => {
  const [facePictures, backPicture, matPicture, actionPictures] = await Promise.all([
    loadEach(CARD_KEYS, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    flatPicture(mat, MAT_ACROSS),
    loadEach(ACTIONS, (key) => flatPicture(actions[key], ACTION_ACROSS)),
  ])
  return { faces: facePictures, back: backPicture, mat: matPicture, actions: actionPictures }
})

export type Faces = {
  /** The face of a card, by its key in the engine's catalogue: its picture from Sanity, drawn as the sheet draws it (a card held the other way up is turned by its pose), or a stand-in that says `[missing: cards.<key>.image]` */
  face: (key: CardKey) => Texture
  /** The back of every card: the picture of the `game` document, or a stand-in that says `[missing: game.cardBack]` */
  back: Texture
  /** The pictogram of each action, A to D: the picture of the `game` document, or a stand-in of its proportions that says `[missing: game.<field>]` */
  action: (key: ActionKey) => FlatPicture
  /** The mat, null while the `game` document has none: a plain mat of the settings' colours is laid then */
  mat: FlatPicture | null
}

/**
 * The faces and the back of the cards, the pictograms of the actions and the mat, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn: nothing shows a card half
 * drawn. Every picture Sanity does not have shows as a stand-in with its key on it, so the gap stays in sight; the game reads what is published, so a picture that is still a draft is missing too.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { faces, back, mat, actions } = use(pictures({ faces: catalog.faces, back: catalog.backUrl, mat: catalog.matUrl, actions: catalog.actions }))
  return {
    face: (key) => faces[key] ?? standIn(`card-${key}`, CARD_SIZE, { label: missing(`cards.${key}.image`) }),
    back: back ?? standIn("card-back", CARD_SIZE, { label: missing("game.cardBack") }),
    action: (key) => actions[key] ?? { texture: standIn(`action-${key}`, { width: ACTION_ASPECT, height: 1 }, { label: missing(`game.${ACTION_FIELDS[key]}`) }), aspect: ACTION_ASPECT },
    mat,
  }
}
