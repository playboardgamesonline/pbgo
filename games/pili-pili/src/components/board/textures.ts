"use client"

import { CATALOGUE, type CardKey, MISSION_KEYS, type MissionKey, numberOf } from "@pili-pili/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, cardPicture, flatPicture, loadEach, pictureLoader, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD } from "./layout"

/** The size of a card of the game in world units: the same for every card */
export const CARD_SIZE: CardSize = CARD

/** Pixels across a face and a back: the size of the pictures */
const ACROSS = 500

/** What the pictures of the table are loaded from: the addresses of the catalog */
type Addresses = { faces: ClientCatalog["faces"]; back: string | null; missions: Record<MissionKey, string | null>; missionBack: string | null; pili: string | null }

const pictures = pictureLoader(async ({ faces, back, missions, missionBack, pili }: Addresses) => {
  const [facePictures, backPicture, missionPictures, missionBackPicture, piliPicture] = await Promise.all([
    loadEach(CATALOGUE, (key) => cardPicture(faces[key], CARD_SIZE, ACROSS)),
    cardPicture(back, CARD_SIZE, ACROSS),
    loadEach(MISSION_KEYS, (key) => cardPicture(missions[key], CARD_SIZE, ACROSS)),
    cardPicture(missionBack, CARD_SIZE, ACROSS),
    // In its own proportions, not laid on a card: the plates draw it in a row
    flatPicture(pili, ACROSS),
  ])
  return { faces: facePictures, back: backPicture, missions: missionPictures, missionBack: missionBackPicture, pili: piliPicture?.texture ?? null }
})

export type Faces = {
  /** The face of a card by its key in the engine's catalogue: its picture from Sanity, or a stand-in that prints its number (the Joker's name) in its corners and says what picture is missing */
  face: (key: CardKey) => Texture
  /** The back of the cards: the picture of the `game` document, or a stand-in */
  back: Texture
  /** The face of a Mission card by its key, or a stand-in that writes its name */
  mission: (key: MissionKey) => Texture
  /** The back of the Mission cards, what a Mission card held up to be read shows on its other side */
  missionBack: Texture
  /** One Pili, the chili the plates draw once per Pili; null while Sanity has none: the plates then write the count */
  pili: Texture | null
}

/**
 * The faces and the backs, from the pictures of the catalog. It suspends until they are all in, so the `Table` reports itself loaded (`onLoaded`) once the cards can be drawn. Every card Sanity does not have shows as a
 * stand-in: a numbered card with its number in its corners, so that a hand can be played before the art is uploaded, and the key of the missing picture across its middle, so that the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const { words } = catalog
  const loaded = use(
    pictures({ faces: catalog.faces, back: catalog.backUrl, missions: Object.fromEntries(MISSION_KEYS.map((key) => [key, catalog.missions[key].face])) as Addresses["missions"], missionBack: catalog.missionBackUrl, pili: catalog.piliUrl }),
  )
  return {
    face: (key) => loaded.faces[key] ?? standIn(key, CARD_SIZE, { label: missing(key), corner: numberOf(key)?.toString() ?? words.joker }),
    back: loaded.back ?? standIn("back", CARD_SIZE, { label: missing("cardBack") }),
    mission: (key) => loaded.missions[key] ?? standIn(`mission:${key}`, CARD_SIZE, { label: catalog.missions[key].name }),
    missionBack: loaded.missionBack ?? standIn("mission-back", CARD_SIZE, { label: missing("missionBack") }),
    pili: loaded.pili,
  }
}
